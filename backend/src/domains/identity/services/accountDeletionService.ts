import { createHash } from 'crypto';
import mongoose from 'mongoose';
import { IdentityRepository, IdentityUser } from '../../../postgres/identityRepository';
import { Cart } from '../../../models/Cart';
import { User } from '../../../models/User';
import { Order } from '../../../models/Order';
import { Payment } from '../../../models/Payment';
import Otp from '../../../models/Otp';
import Notification from '../../../models/Notification';
import UserSession from '../../../models/UserSession';
import UserDeviceToken from '../../../models/UserDeviceToken';

export interface AccountDeletionIdentifiers {
  phone?: string | null;
  email?: string | null;
}

export interface AccountDeletionOptions {
  accessToken?: string;
  refreshToken?: string;
}

export interface AccountDeletionDependencies {
  identity: {
    findById(id: string): Promise<IdentityUser | null>;
    deactivateForAccountDeletion(
      id: string,
      replacementPhone: string,
      identifiers: AccountDeletionIdentifiers,
    ): Promise<unknown>;
  };
  mongo: {
    findAccount(id: string): Promise<AccountDeletionIdentifiers | null>;
    startSession(): Promise<any>;
    cleanup(input: {
      id: string;
      oldIdentifiers: AccountDeletionIdentifiers;
      replacementPhone: string;
      session: any;
    }): Promise<void>;
  };
  revokeTokens(id: string, options: AccountDeletionOptions): Promise<void>;
}

export class AccountDeletionError extends Error {
  constructor(
    message: string,
    readonly code: 'ACCOUNT_NOT_FOUND' | 'ACCOUNT_DELETION_FAILED' | 'ACCOUNT_DELETION_PARTIAL',
    readonly partial = false,
  ) {
    super(message);
    this.name = 'AccountDeletionError';
  }
}

export function buildAccountDeletionMutationPlan(id: string, replacementPhone: string) {
  const userId = new mongoose.Types.ObjectId(id);
  return {
    userId,
    orderFilter: { userId },
    orderUpdate: {
      $set: {
        'address.name': 'Deleted account',
        'address.phone': replacementPhone,
        customerName: 'Deleted account',
        customerPhone: replacementPhone,
      },
      $unset: { customerEmail: '' },
    },
    paymentFilter: { userId },
    paymentUpdate: {
      $set: {
        'userDetails.name': 'Deleted account',
        'userDetails.email': `deleted-${id}@invalid.example`,
        'userDetails.phone': replacementPhone,
      },
    },
    userFilter: { _id: userId },
    userUpdate: {
      $set: {
        name: 'Deleted account',
        phone: replacementPhone,
        isDeleted: true,
        deletedAt: new Date(),
        status: 'suspended',
        isProfileComplete: false,
        mobileVerified: false,
        notificationPreferences: {},
        oauthProviders: [],
        addresses: [],
        referralCode: null,
        referredBy: null,
      },
      $unset: { email: '', avatar: '', passwordHash: '', pushToken: '', expoPushToken: '', deliveryProfile: '' },
    },
  };
}

function replacementPhoneForIdentity(id: string): string {
  // PostgreSQL and Mongo currently require a valid 10-digit phone. Use a
  // stable synthetic number so retries after a cross-store partial failure
  // converge on the same anonymized identity without adding a schema field.
  const suffix = BigInt(`0x${createHash('sha256').update(id).digest('hex').slice(0, 16)}`) % 1_000_000_000n;
  return `8${suffix.toString().padStart(9, '0')}`;
}

function tokenTtlSeconds(token: string | undefined, fallback: number): number {
  if (!token) return 0;
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) as { exp?: number };
    if (typeof payload.exp === 'number') return Math.max(1, Math.ceil(payload.exp - Date.now() / 1000));
  } catch {
    // A token that cannot be decoded is not safe to blacklist by a guessed TTL.
  }
  return fallback;
}

async function revokeRedisTokens(_id: string, options: AccountDeletionOptions): Promise<void> {
  const redisClient = require('../../../config/redis').default;
  const revocations = [
    { key: options.accessToken ? `blacklist:access:${options.accessToken}` : '', ttl: tokenTtlSeconds(options.accessToken, 24 * 60 * 60) },
    { key: options.refreshToken ? `blacklist:refresh:${options.refreshToken}` : '', ttl: tokenTtlSeconds(options.refreshToken, 7 * 24 * 60 * 60) },
  ].filter((entry) => entry.key && entry.ttl > 0);
  if (!revocations.length) return;

  if (typeof redisClient.multi === 'function') {
    const transaction = redisClient.multi();
    for (const entry of revocations) transaction.set(entry.key, 'revoked', { EX: entry.ttl });
    const result = await transaction.exec();
    if (!Array.isArray(result) || result.length !== revocations.length || result.some((value: unknown) => value == null)) {
      throw new Error('Session revocation did not confirm every token');
    }
    return;
  }

  for (const entry of revocations) {
    const result = await redisClient.set(entry.key, 'revoked', { EX: entry.ttl });
    if (result !== 'OK' && result !== true) throw new Error('Session revocation did not confirm every token');
  }
}

const defaultDependencies: AccountDeletionDependencies = {
  identity: {
    findById: (id) => new IdentityRepository().findById(id),
    deactivateForAccountDeletion: (id, phone, identifiers) =>
      new IdentityRepository().deactivateForAccountDeletion(id, phone, identifiers),
  },
  mongo: {
    async findAccount(id) {
      const user = await User.findById(id).select('phone email').lean();
      return user ? { phone: user.phone, email: user.email } : null;
    },
    startSession: () => mongoose.startSession(),
    async cleanup({ id, oldIdentifiers, replacementPhone, session }) {
      const userId = new mongoose.Types.ObjectId(id);
      const mutationPlan = buildAccountDeletionMutationPlan(id, replacementPhone);
      const phoneValues = [...new Set([oldIdentifiers.phone, replacementPhone].filter(Boolean))];
      const emailValues = [...new Set([oldIdentifiers.email].filter(Boolean))];

      await Cart.deleteMany({ userId }).session(session);
      await Otp.deleteMany({ $or: [
        ...(phoneValues.length ? [{ phone: { $in: phoneValues } }] : []),
        ...(emailValues.length ? [{ email: { $in: emailValues } }] : []),
      ] }).session(session);
      await Notification.deleteMany({ userId }).session(session);
      await UserSession.deleteMany({ userId: id }).session(session);
      await UserDeviceToken.deleteMany({ userId }).session(session);

      // Preserve the stable user reference on financial/order records for
      // dispute, fraud and claim history. Remove direct customer contact data.
      await Order.updateMany(mutationPlan.orderFilter, mutationPlan.orderUpdate, { session });
      await Payment.updateMany(mutationPlan.paymentFilter, mutationPlan.paymentUpdate, { session });
      await User.updateOne(mutationPlan.userFilter, mutationPlan.userUpdate, { session });
    },
  },
  revokeTokens: revokeRedisTokens,
};

export function createAccountDeletionService(dependencies: AccountDeletionDependencies) {
  return async function deleteAccountAcrossStores(id: string, options: AccountDeletionOptions = {}) {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      throw new AccountDeletionError('Account identity was not found', 'ACCOUNT_NOT_FOUND');
    }

    const [identity, mongoAccount] = await Promise.all([
      dependencies.identity.findById(id),
      dependencies.mongo.findAccount(id),
    ]);
    if (!identity) throw new AccountDeletionError('Account identity was not found', 'ACCOUNT_NOT_FOUND');

    const identifiers: AccountDeletionIdentifiers = {
      phone: mongoAccount?.phone || identity.phone,
      email: mongoAccount?.email || identity.email,
    };
    const replacementPhone = replacementPhoneForIdentity(id);
    const session = await dependencies.mongo.startSession();
    let postgresDeactivated = false;

    try {
      await session.startTransaction();
      await dependencies.mongo.cleanup({ id, oldIdentifiers: identifiers, replacementPhone, session });

      const deactivated = await dependencies.identity.deactivateForAccountDeletion(id, replacementPhone, identifiers);
      if (!deactivated) throw new AccountDeletionError('Account identity was not found', 'ACCOUNT_NOT_FOUND');
      postgresDeactivated = true;

      // PostgreSQL soft-deactivation denies every outstanding bearer and
      // refresh token; Redis revokes the presented tokens explicitly.
      await dependencies.revokeTokens(id, options);
      await session.commitTransaction();
      return { userId: id, deactivated: true, financialHistoryPreserved: true };
    } catch (error) {
      await session.abortTransaction().catch(() => undefined);
      if (error instanceof AccountDeletionError) throw error;
      throw new AccountDeletionError(
        postgresDeactivated
          ? 'Account access is disabled, but cleanup did not finish. Retry account deletion.'
          : 'Account deletion failed before the identity was disabled. Retry account deletion.',
        postgresDeactivated ? 'ACCOUNT_DELETION_PARTIAL' : 'ACCOUNT_DELETION_FAILED',
        postgresDeactivated,
      );
    } finally {
      await session.endSession();
    }
  };
}

export const deleteAccountAcrossStores = createAccountDeletionService(defaultDependencies);
