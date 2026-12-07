import express, { Application } from 'express';
import request from 'supertest';
import * as jwt from 'jsonwebtoken';

jest.mock('../../../postgres/identityRepository', () => {
  const identities = new Map<string, any>();
  return {
    IdentityRepository: class {
      async findByPhone(phone: string) { return [...identities.values()].find((user) => user.phone === phone) || null; }
      async findByEmail(email: string) { return [...identities.values()].find((user) => user.email === email.toLowerCase()) || null; }
      async findById(id: string) { return identities.get(String(id)) || null; }
      async create(input: any) {
        const user = { ...input, _id: String(input._id), isDeleted: false, status: input.status || 'active' };
        identities.set(user._id, user);
        return user;
      }
      async update(id: string, patch: any) { const old = identities.get(String(id)); if (!old) return null; const next = { ...old, ...patch }; identities.set(String(id), next); return next; }
      async linkOAuth(id: string, provider: string, providerId: string) { const user = identities.get(String(id)); if (user) user.oauthProviders = [...(user.oauthProviders || []), { provider, providerId }]; }
      async delete(id: string) { return identities.delete(String(id)); }
    },
  };
});

jest.mock('../services/accountDeletionService', () => ({
  deleteAccountAcrossStores: jest.fn(async (userId: string) => ({ userId, deactivated: true, financialHistoryPreserved: true })),
}));

import authRoutes from '../routes/auth';
import userRoutes from '../routes/user';
import { User } from '../../../models/User';
import Otp from '../../../models/Otp';
import { PendingUser } from '../../../models/PendingUser';
import { logger } from '../../../utils/logger';
import { registerMongoIdentityFixture } from '../../../../tests/helpers/mongoIdentityFixtureStore';

// MongoDB lifecycle is isolated per suite by tests/setup-globals.ts.

const createTestApp = (): Application => {
  const app = express();
  app.use(express.json());

  // Mount ONLY the Identity/auth routes under /api/auth
  app.use('/api/auth', authRoutes);
  app.use('/api/user', userRoutes);

  return app;
};

const registerSignupIdentityForMiddleware = async (signup: any): Promise<void> => {
  const id = signup?.body?.user?.id || signup?.body?.user?._id;
  if (!id) throw new Error('Signup response did not include an identity ID');
  const user = await User.findById(id);
  if (!user) throw new Error(`Signup identity ${id} was not persisted to the Mongo fixture`);
  registerMongoIdentityFixture(user);
};

describe('Identity Domain - Auth Integration', () => {
  let app: Application;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('POST /api/auth/signup', () => {
    it('registers a new user successfully', async () => {
      await Otp.create({
        phone: '9999999999',
        type: 'signup',
        otp: '123456',
        isUsed: true,
        expiresAt: new Date(Date.now() + 60_000),
      });

      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          phone: '9999999999',
          password: 'StrongPass@123',
          pincode: '500001',
        });

      expect(res.status).toBeGreaterThanOrEqual(200);
      expect(res.status).toBeLessThan(300);

      const userInDb = await User.findOne({ email: 'test@example.com' });
      expect(userInDb).not.toBeNull();
      const { IdentityRepository } = require('../../../postgres/identityRepository');
      const canonicalIdentity = await new IdentityRepository().findByPhone('9999999999');
      expect(canonicalIdentity?._id).toBe(String(userInDb?._id));
    });

    it('rejects duplicate registration with same email', async () => {
      await Otp.create({
        phone: '7777777777',
        type: 'signup',
        otp: '123456',
        isUsed: true,
        expiresAt: new Date(Date.now() + 60_000),
      });

      // Seed initial user directly via model
      await User.create({
        name: 'Existing User',
        email: 'duplicate@example.com',
        phone: '8888888888',
        password: 'HashedPassword',
      });

      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'New User',
          email: 'duplicate@example.com',
          phone: '7777777777',
          password: 'StrongPass@123',
          pincode: '500001',
        });

      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    it('requires a successfully verified signup OTP', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Unverified User', phone: '6666666666' });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('PHONE_VERIFICATION_REQUIRED');
      expect(await User.findOne({ phone: '6666666666' })).toBeNull();
    });

    it('registers only after the public OTP verification flow succeeds', async () => {
      const phone = '6666666667';
      await Otp.create({
        phone,
        type: 'signup',
        otp: '123456',
        expiresAt: new Date(Date.now() + 60_000),
      });

      const verify = await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone, otp: '123456' });
      expect(verify.status).toBe(200);
      expect(verify.body.requiresOnboarding).toBe(true);

      const signupRes = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Verified Signup', phone });
      expect(signupRes.status).toBe(201);
      expect(signupRes.body.user.phone).toBe(phone);
      expect((await User.findOne({ phone }))?.mobileVerified).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await User.deleteMany({});
      await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Login User',
          email: 'login@example.com',
          phone: '9876543210',
          password: '123456',
          pincode: '500001',
        });
    });

    it('logs in with email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com',
          password: '123456',
        });

      // Password login is disabled - expect 401 with PASSWORD_LOGIN_DISABLED
      expect(res.status).toBe(401);
      expect(res.body?.error).toBe('PASSWORD_LOGIN_DISABLED');
      expect(res.body?.message).toContain('OTP or Google OAuth');
    });

    it('logs in with phone', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          phone: '9876543210',
          password: '123456',
        });

      // Password login is disabled - expect 401 with PASSWORD_LOGIN_DISABLED
      expect(res.status).toBe(401);
      expect(res.body?.error).toBe('PASSWORD_LOGIN_DISABLED');
      expect(res.body?.message).toContain('OTP or Google OAuth');
    });

    it('logs in with identifier', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          identifier: 'login@example.com',
          password: '123456',
        });

      // Password login is disabled - expect 401 with PASSWORD_LOGIN_DISABLED
      expect(res.status).toBe(401);
      expect(res.body?.error).toBe('PASSWORD_LOGIN_DISABLED');
      expect(res.body?.message).toContain('OTP or Google OAuth');
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('rejects an expired refresh token before identity lookup', async () => {
      const expiredToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011' },
        process.env.JWT_REFRESH_SECRET || 'test-jwt-refresh-secret-key',
        { expiresIn: -1 },
      );

      const res = await request(app).post('/api/auth/refresh').send({ refreshToken: expiredToken });

      expect(res.status).toBe(401);
      expect(res.body).not.toHaveProperty('accessToken');
      expect(res.body).not.toHaveProperty('refreshToken');
    });

    it('fails closed when Redis cannot check refresh-token revocation', async () => {
      const redisClient = require('../../../config/redis').default;
      const getSpy = jest.spyOn(redisClient, 'get').mockRejectedValue(new Error('redis unavailable'));
      const refreshToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011' },
        process.env.JWT_REFRESH_SECRET || 'test-jwt-refresh-secret-key',
        { expiresIn: '5m' },
      );

      try {
        const res = await request(app).post('/api/auth/refresh').send({ refreshToken });
        expect(res.status).toBe(503);
        expect(res.body.error).toBe('AUTH_REVOCATION_UNAVAILABLE');
        expect(res.body).not.toHaveProperty('accessToken');
      } finally {
        getSpy.mockRestore();
      }
    });

    it('rejects a refresh token already revoked in Redis', async () => {
      const redisClient = require('../../../config/redis').default;
      const refreshToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011' },
        process.env.JWT_REFRESH_SECRET || 'test-jwt-refresh-secret-key',
        { expiresIn: '5m' },
      );
      await redisClient.set(`blacklist:refresh:${refreshToken}`, 'revoked', { EX: 300 });
      const res = await request(app).post('/api/auth/refresh').send({ refreshToken });
      expect(res.status).toBe(401);
      expect(res.body).not.toHaveProperty('accessToken');
    });
  });

  describe('POST /api/auth/logout', () => {
    const createSession = async (phone: string) => {
      await Otp.create({ phone, type: 'signup', otp: '123456', isUsed: true, expiresAt: new Date(Date.now() + 60_000) });
      const signup = await request(app).post('/api/auth/signup').send({ name: 'Logout User', phone });
      await registerSignupIdentityForMiddleware(signup);
      return signup;
    };

    it('revokes the access and refresh tokens for the authenticated account', async () => {
      const signup = await createSession('9123456788');
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${signup.body.accessToken}`)
        .send({ refreshToken: signup.body.refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.tokensRevoked).toBe(2);
      const refreshRes = await request(app).post('/api/auth/refresh').send({ refreshToken: signup.body.refreshToken });
      expect(refreshRes.status).toBe(401);
    });

    it('does not report logout success when Redis cannot persist revocations', async () => {
      const signup = await createSession('9123456787');
      const redisClient = require('../../../config/redis').default;
      const execSpy = jest.spyOn(redisClient.multi(), 'exec').mockRejectedValue(new Error('redis unavailable'));
      const multiSpy = jest.spyOn(redisClient, 'multi').mockReturnValue({
        set: jest.fn().mockReturnThis(),
        exec: execSpy,
      } as any);
      try {
        const res = await request(app)
          .post('/api/auth/logout')
          .set('Authorization', `Bearer ${signup.body.accessToken}`)
          .send({ refreshToken: signup.body.refreshToken });
        expect(res.status).toBe(503);
        expect(res.body.error).toBe('AUTH_REVOCATION_UNAVAILABLE');
        expect(res.body.success).toBe(false);
      } finally {
        multiSpy.mockRestore();
        execSpy.mockRestore();
      }
    });

    it('rejects a refresh token belonging to another account', async () => {
      const phone = '9123456789';
      await Otp.create({ phone, type: 'signup', otp: '123456', isUsed: true, expiresAt: new Date(Date.now() + 60_000) });
      const signup = await request(app).post('/api/auth/signup').send({ name: 'Logout User', phone });
      expect(signup.status).toBe(201);
      await registerSignupIdentityForMiddleware(signup);
      const otherRefreshToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439012' },
        process.env.JWT_REFRESH_SECRET || 'test-jwt-refresh-secret-key',
        { expiresIn: '5m' },
      );
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${signup.body.accessToken}`)
        .send({ refreshToken: otherRefreshToken });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('DELETE /api/auth/delete-account', () => {
    it('calls the cross-store deactivation service with both presented session tokens', async () => {
      const signup = await (async () => {
        const phone = '9123456785';
        await Otp.create({ phone, type: 'signup', otp: '123456', isUsed: true, expiresAt: new Date(Date.now() + 60_000) });
        return request(app).post('/api/auth/signup').send({ name: 'Delete User', phone });
      })();
      await registerSignupIdentityForMiddleware(signup);
      const service = require('../services/accountDeletionService').deleteAccountAcrossStores;
      const res = await request(app)
        .delete('/api/auth/delete-account')
        .set('Authorization', `Bearer ${signup.body.accessToken}`)
        .send({ refreshToken: signup.body.refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/deactivated/i);
      expect(service).toHaveBeenCalledWith(String(signup.body.user.id), {
        accessToken: signup.body.accessToken,
        refreshToken: signup.body.refreshToken,
      });
    });

    it('does not report success when the cross-store cleanup is partial', async () => {
      const phone = '9123456784';
      await Otp.create({ phone, type: 'signup', otp: '123456', isUsed: true, expiresAt: new Date(Date.now() + 60_000) });
      const signup = await request(app).post('/api/auth/signup').send({ name: 'Partial Delete User', phone });
      await registerSignupIdentityForMiddleware(signup);
      const service = require('../services/accountDeletionService').deleteAccountAcrossStores;
      (service as jest.Mock).mockRejectedValueOnce(Object.assign(new Error('cleanup incomplete'), { code: 'ACCOUNT_DELETION_PARTIAL', partial: true }));
      const res = await request(app)
        .delete('/api/auth/delete-account')
        .set('Authorization', `Bearer ${signup.body.accessToken}`)
        .send({ refreshToken: signup.body.refreshToken });
      expect(res.status).toBe(503);
      expect(res.body.error).toBe('ACCOUNT_DELETION_PARTIAL');
    });
  });

  it('uses the same cross-store service for the /api/user deletion alias', async () => {
    const phone = '9123456783';
    await Otp.create({ phone, type: 'signup', otp: '123456', isUsed: true, expiresAt: new Date(Date.now() + 60_000) });
    const signup = await request(app).post('/api/auth/signup').send({ name: 'Alias Delete User', phone });
    await registerSignupIdentityForMiddleware(signup);
    const service = require('../services/accountDeletionService').deleteAccountAcrossStores;
    const res = await request(app)
      .delete('/api/user/delete-account')
      .set('Authorization', `Bearer ${signup.body.accessToken}`)
      .send({ refreshToken: signup.body.refreshToken });
    expect(res.status).toBe(200);
    expect(service).toHaveBeenCalledWith(String(signup.body.user.id), {
      accessToken: signup.body.accessToken,
      refreshToken: signup.body.refreshToken,
    });
  });

  describe('POST /api/auth/complete-onboarding with an existing account', () => {
    const phone = '9876543210';

    const onboardingHeaders = () => {
      const token = jwt.sign(
        { authState: 'GOOGLE_AUTH_ONLY', email: 'verified-google@example.com' },
        process.env.JWT_SECRET || 'test-jwt-secret-key',
        { expiresIn: '30m' },
      );
      return { Authorization: `Bearer ${token}` };
    };

    beforeEach(async () => {
      await User.create({ name: 'Existing User', phone });
    });

    it.each([
      ['suspended', { status: 'suspended' }],
      ['pending', { status: 'pending' }],
      ['deleted', { isDeleted: true }],
    ])('does not issue tokens or consume an OTP for a %s account', async (_label, overrides) => {
      await User.deleteMany({ phone });
      await User.create({ name: 'Restricted User', phone, ...overrides });
      const otpRecord = await Otp.create({
        phone,
        type: 'login',
        otp: '123456',
        expiresAt: new Date(Date.now() + 60_000),
      });

      const res = await request(app)
        .post('/api/auth/complete-onboarding')
        .set(onboardingHeaders())
        .send({ name: 'Restricted User', phone, otp: '123456' });

      expect(res.status).toBe(403);
      expect(res.body).not.toHaveProperty('accessToken');
      expect(res.body).not.toHaveProperty('refreshToken');
      expect((await Otp.findById(otpRecord._id))?.isUsed).toBe(false);
    });

    it('does not issue a token for an expired login OTP', async () => {
      await Otp.create({
        phone,
        type: 'login',
        otp: '123456',
        expiresAt: new Date(Date.now() - 60_000),
      });

      const res = await request(app)
        .post('/api/auth/complete-onboarding')
        .set(onboardingHeaders())
        .send({ name: 'Existing User', phone, otp: '123456' });

      expect(res.status).toBe(409);
      expect(res.body).not.toHaveProperty('accessToken');
    });

    it('does not issue app tokens when the matching phone has no login OTP', async () => {
      const res = await request(app)
        .post('/api/auth/complete-onboarding')
        .set(onboardingHeaders())
        .send({ name: 'Existing User', phone, otp: '123456' });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('PHONE_VERIFICATION_REQUIRED');
      expect(res.body).not.toHaveProperty('accessToken');
      expect(res.body).not.toHaveProperty('refreshToken');
      expect(res.body).not.toHaveProperty('token');
    });

    it('rejects an incorrect login OTP without issuing app tokens', async () => {
      const otpRecord = await Otp.create({
        phone,
        type: 'login',
        otp: '123456',
        expiresAt: new Date(Date.now() + 60_000),
      });

      const res = await request(app)
        .post('/api/auth/complete-onboarding')
        .set(onboardingHeaders())
        .send({ name: 'Existing User', phone, otp: '654321' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('INVALID_OTP');
      expect(res.body).not.toHaveProperty('accessToken');
      expect(res.body).not.toHaveProperty('refreshToken');
      expect((await Otp.findById(otpRecord._id))?.attempts).toBe(1);
    });

    it('issues app tokens only after consuming a valid login OTP', async () => {
      const otpRecord = await Otp.create({
        phone,
        type: 'login',
        otp: '123456',
        expiresAt: new Date(Date.now() + 60_000),
      });

      const res = await request(app)
        .post('/api/auth/complete-onboarding')
        .set(onboardingHeaders())
        .send({ name: 'Existing User', phone, otp: '123456' });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.refreshToken).toEqual(expect.any(String));
      expect((await Otp.findById(otpRecord._id))?.isUsed).toBe(true);
    });
  });

  it('registers a new Google-onboarded identity in PostgreSQL and Mongo with the same ID', async () => {
    const phone = '9123456786';
    await Otp.create({ phone, type: 'signup', otp: '123456', expiresAt: new Date(Date.now() + 60_000) });
    const token = jwt.sign(
      { authState: 'GOOGLE_AUTH_ONLY', email: 'google-new@example.com', name: 'Google New', provider: 'google', providerId: 'google-subject-1' },
      process.env.JWT_SECRET || 'test-jwt-secret-key',
      { expiresIn: '30m' },
    );
    const res = await request(app)
      .post('/api/auth/complete-onboarding')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Google New', phone, otp: '123456' });
    expect(res.status).toBe(200);
    const mongoUser = await User.findOne({ phone });
    const { IdentityRepository } = require('../../../postgres/identityRepository');
    const pgUser = await new IdentityRepository().findByPhone(phone);
    expect(String(mongoUser?._id)).toBe(pgUser?._id);
    expect(pgUser?.oauthProviders).toContainEqual({ provider: 'google', providerId: 'google-subject-1' });
  });

  it('registers a pending-user verification identity in PostgreSQL and Mongo with the same ID', async () => {
    const phone = '9123456782';
    const pendingUser = await PendingUser.create({
      name: 'Pending User',
      email: 'pending-user@example.com',
      phone,
      passwordHash: 'hashed-test-password',
      expiresAt: new Date(Date.now() + 60_000),
    });
    await Otp.create({ phone, type: 'verification', otp: '123456', expiresAt: new Date(Date.now() + 60_000) });
    const res = await request(app)
      .post('/api/user/verify-mobile')
      .send({ phone, otp: '123456', pendingUserId: String(pendingUser._id) });
    expect(res.status).toBe(201);
    const mongoUser = await User.findOne({ phone });
    const { IdentityRepository } = require('../../../postgres/identityRepository');
    const pgUser = await new IdentityRepository().findByPhone(phone);
    expect(String(mongoUser?._id)).toBe(pgUser?._id);
    expect(pgUser?.email).toBe('pending-user@example.com');
  });

  describe('POST /api/auth/send-otp logging', () => {
    it('does not log phone numbers or generated OTP values', async () => {
      const phone = '9876543210';
      const previousMockOtp = process.env.MOCK_OTP;
      process.env.MOCK_OTP = 'true';
      const logSpies = [
        jest.spyOn(logger, 'info').mockImplementation(() => undefined),
        jest.spyOn(logger, 'warn').mockImplementation(() => undefined),
        jest.spyOn(logger, 'error').mockImplementation(() => undefined),
        jest.spyOn(console, 'log').mockImplementation(() => undefined),
        jest.spyOn(console, 'error').mockImplementation(() => undefined),
      ];

      try {
        const res = await request(app).post('/api/auth/send-otp').send({ phone });
        expect(res.status).toBe(200);

        const otpRecord = await Otp.findOne({ phone, type: 'signup' }).sort({ createdAt: -1 });
        const capturedLogs = JSON.stringify(logSpies.map((spy) => spy.mock.calls));
        expect(capturedLogs).not.toContain(phone);
        expect(capturedLogs).not.toContain(otpRecord?.otp);
      } finally {
        if (previousMockOtp === undefined) delete process.env.MOCK_OTP;
        else process.env.MOCK_OTP = previousMockOtp;
        logSpies.forEach((spy) => spy.mockRestore());
      }
    });
  });
});
