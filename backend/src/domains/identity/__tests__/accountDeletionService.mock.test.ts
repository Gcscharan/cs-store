import {
  AccountDeletionDependencies,
  AccountDeletionError,
  buildAccountDeletionMutationPlan,
  createAccountDeletionService,
} from '../services/accountDeletionService';

const id = '64b000000000000000000001';

function dependencies(overrides: Partial<AccountDeletionDependencies> = {}) {
  const session = {
    startTransaction: jest.fn(async () => undefined),
    commitTransaction: jest.fn(async () => undefined),
    abortTransaction: jest.fn(async () => undefined),
    endSession: jest.fn(async () => undefined),
  };
  const identity = {
    findById: jest.fn(async () => ({
      _id: id,
      phone: '9876543210',
      email: 'customer@example.com',
      name: 'Customer',
      role: 'customer' as const,
      status: 'active' as const,
      isDeleted: false,
      deletedAt: null,
      addresses: [],
      oauthProviders: [],
    })),
    deactivateForAccountDeletion: jest.fn(async () => ({ id, phone: '9876543210', email: 'customer@example.com' })),
  };
  const mongo = {
    findAccount: jest.fn(async () => ({ phone: '9876543210', email: 'customer@example.com' })),
    startSession: jest.fn(async () => session),
    cleanup: jest.fn(async () => undefined),
  };
  const revokeTokens = jest.fn(async () => undefined);
  return {
    session,
    identity,
    mongo,
    revokeTokens,
    service: createAccountDeletionService({ identity, mongo, revokeTokens, ...overrides }),
  };
}

describe('account deletion orchestration', () => {
  it('redacts direct contact fields while retaining order and payment records and their stable user reference', () => {
    const plan = buildAccountDeletionMutationPlan(id, '8123456789');

    expect(plan.orderFilter.userId.toString()).toBe(id);
    expect(plan.orderUpdate.$set['address.name']).toBe('Deleted account');
    expect(plan.orderUpdate.$set['address.phone']).toBe('8123456789');
    expect(plan.orderUpdate.$unset).toEqual({ customerEmail: '' });
    expect(plan.orderUpdate).not.toHaveProperty('$unset.userId');
    expect(plan.paymentFilter.userId.toString()).toBe(id);
    expect(plan.paymentUpdate.$set['userDetails.name']).toBe('Deleted account');
    expect(plan.paymentUpdate.$set['userDetails.phone']).toBe('8123456789');
    expect(plan.paymentUpdate.$set['userDetails.email']).toContain('@invalid.example');
    expect(plan.userUpdate.$set).toMatchObject({ isDeleted: true, status: 'suspended', phone: '8123456789' });
    expect(plan.userUpdate.$unset).toHaveProperty('passwordHash');
  });

  it('soft-deactivates PostgreSQL, revokes presented tokens, then commits Mongo cleanup', async () => {
    const deps = dependencies();

    const result = await deps.service(id, { accessToken: 'access.token.signature', refreshToken: 'refresh.token.signature' });

    expect(deps.mongo.cleanup).toHaveBeenCalledWith(expect.objectContaining({ id, oldIdentifiers: { phone: '9876543210', email: 'customer@example.com' } }));
    expect(deps.identity.deactivateForAccountDeletion).toHaveBeenCalledWith(id, expect.stringMatching(/^8\d{9}$/), {
      phone: '9876543210',
      email: 'customer@example.com',
    });
    expect(deps.revokeTokens).toHaveBeenCalledWith(id, { accessToken: 'access.token.signature', refreshToken: 'refresh.token.signature' });
    expect(deps.session.commitTransaction).toHaveBeenCalledTimes(1);
    expect(deps.session.abortTransaction).not.toHaveBeenCalled();
    expect(result).toMatchObject({ userId: id, deactivated: true, financialHistoryPreserved: true });
  });

  it('fails closed before changing Mongo when PostgreSQL deactivation fails', async () => {
    const deps = dependencies({
      identity: {
        findById: jest.fn(async () => ({
          _id: id, phone: '9876543210', email: null, name: 'Customer', role: 'customer',
          status: 'active', isDeleted: false, deletedAt: null, addresses: [], oauthProviders: [],
        })),
        deactivateForAccountDeletion: jest.fn(async () => { throw new Error('postgres unavailable'); }),
      },
    });

    await expect(deps.service(id)).rejects.toMatchObject({ code: 'ACCOUNT_DELETION_FAILED', partial: false });
    expect(deps.mongo.cleanup).toHaveBeenCalledTimes(1);
    expect(deps.revokeTokens).not.toHaveBeenCalled();
    expect(deps.session.abortTransaction).toHaveBeenCalledTimes(1);
    expect(deps.session.commitTransaction).not.toHaveBeenCalled();
  });

  it('keeps PostgreSQL deactivation fail-closed and retries Mongo cleanup with the same anonymized phone after a partial failure', async () => {
    let identityDeleted = false;
    let mongoCommitted = false;
    let revokeAttempts = 0;
    const session = {
      startTransaction: jest.fn(async () => undefined),
      commitTransaction: jest.fn(async () => { mongoCommitted = true; }),
      abortTransaction: jest.fn(async () => undefined),
      endSession: jest.fn(async () => undefined),
    };
    const identity = {
      findById: jest.fn(async () => ({
        _id: id,
        phone: identityDeleted ? '8000000000' : '9876543210',
        email: identityDeleted ? null : 'customer@example.com',
        name: identityDeleted ? 'Deleted account' : 'Customer',
        role: 'customer' as const,
        status: identityDeleted ? 'suspended' as const : 'active' as const,
        isDeleted: identityDeleted,
        deletedAt: identityDeleted ? new Date() : null,
        addresses: [],
        oauthProviders: [],
      })),
      deactivateForAccountDeletion: jest.fn(async (_id: string, replacementPhone: string) => {
        identityDeleted = true;
        return { id, phone: replacementPhone, email: null };
      }),
    };
    const mongo = {
      findAccount: jest.fn(async () => mongoCommitted
        ? { phone: '8000000000', email: null }
        : { phone: '9876543210', email: 'customer@example.com' }),
      startSession: jest.fn(async () => session),
      cleanup: jest.fn(async () => undefined),
    };
    const revokeTokens = jest.fn(async () => {
      revokeAttempts += 1;
      if (revokeAttempts === 1) throw new Error('Redis unavailable');
    });
    const service = createAccountDeletionService({ identity, mongo, revokeTokens });

    let firstFailure: unknown;
    try { await service(id, { accessToken: 'token' }); } catch (error) { firstFailure = error; }
    expect(firstFailure).toBeInstanceOf(AccountDeletionError);
    expect(firstFailure).toMatchObject({ code: 'ACCOUNT_DELETION_PARTIAL', partial: true });
    expect(identityDeleted).toBe(true);
    expect(mongoCommitted).toBe(false);
    const firstReplacement = identity.deactivateForAccountDeletion.mock.calls[0][1];
    expect(session.abortTransaction).toHaveBeenCalledTimes(1);

    const success = await service(id, { accessToken: 'token' });

    const retryReplacement = identity.deactivateForAccountDeletion.mock.calls[1][1];
    expect(retryReplacement).toBe(firstReplacement);
    expect(mongoCommitted).toBe(true);
    expect(session.commitTransaction).toHaveBeenCalledTimes(1);
    expect(success).toMatchObject({ userId: id, deactivated: true });
  });

  it('rejects malformed IDs and missing PostgreSQL identities without opening a transaction', async () => {
    const deps = dependencies();
    await expect(deps.service('not-an-id')).rejects.toMatchObject({ code: 'ACCOUNT_NOT_FOUND' });
    deps.identity.findById.mockResolvedValueOnce(null);
    await expect(deps.service(id)).rejects.toMatchObject({ code: 'ACCOUNT_NOT_FOUND' });
    expect(deps.mongo.startSession).not.toHaveBeenCalled();
  });
});
