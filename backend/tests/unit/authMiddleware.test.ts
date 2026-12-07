import jwt from 'jsonwebtoken';
import { authenticateToken, requireDeliveryRole, requireRole } from '../../src/middleware/auth';

const mockFindById = jest.fn();
const mockRedisGet = jest.fn();

jest.mock('../../src/config/redis', () => ({
  default: { get: (...args: unknown[]) => mockRedisGet(...args) },
}));

// full-safe config maps the middleware's PostgreSQL import to this adapter;
// mock the mapped module so the unit contract controls its repository result.
jest.mock('../helpers/identityRepositoryAuthTestAdapter', () => ({
  IdentityRepository: jest.fn().mockImplementation(() => ({ findById: (...args: unknown[]) => mockFindById(...args) })),
}));

type MockResponse = {
  statusCode?: number;
  body?: unknown;
  status: jest.Mock;
  json: jest.Mock;
};

const makeResponse = (): MockResponse => {
  const response: MockResponse = {
    status: jest.fn((code: number) => {
      response.statusCode = code;
      return response;
    }),
    json: jest.fn((body: unknown) => {
      response.body = body;
      return response;
    }),
  };
  return response;
};

const makeRequest = (token?: string, user?: Record<string, unknown>) => ({
  headers: token ? { authorization: `Bearer ${token}` } : {},
  user,
} as any);

describe('authentication and role middleware', () => {
  const jwtSecret = 'middleware-test-secret';
  const userId = '64c13ab08edf48a008793cac';

  beforeEach(() => {
    process.env.JWT_SECRET = jwtSecret;
    mockFindById.mockReset();
    mockRedisGet.mockReset().mockResolvedValue(null);
  });

  it('rejects a revoked access token before identity lookup', async () => {
    mockRedisGet.mockResolvedValue('revoked');
    const req = makeRequest(jwt.sign({ userId }, jwtSecret));
    const res = makeResponse();
    const next = jest.fn();

    await authenticateToken(req, res as any, next);

    expect(res.statusCode).toBe(401);
    expect(res.body).toMatchObject({ code: 'TOKEN_REVOKED' });
    expect(mockFindById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects expired access tokens without querying identity state', async () => {
    const expiredToken = jwt.sign({ userId }, jwtSecret, { expiresIn: -1 });
    const req = makeRequest(expiredToken);
    const res = makeResponse();
    const next = jest.fn();

    await authenticateToken(req, res as any, next);

    expect(res.statusCode).toBe(401);
    expect(res.body).toMatchObject({ code: 'TOKEN_EXPIRED' });
    expect(mockFindById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('fails closed when Redis cannot check the access-token blacklist', async () => {
    mockRedisGet.mockRejectedValue(new Error('redis unavailable'));
    const req = makeRequest(jwt.sign({ userId }, jwtSecret));
    const res = makeResponse();
    const next = jest.fn();

    await authenticateToken(req, res as any, next);

    expect(res.statusCode).toBe(503);
    expect(res.body).toMatchObject({ code: 'AUTH_VERIFICATION_UNAVAILABLE' });
    expect(JSON.stringify(res.body)).not.toContain('redis unavailable');
    expect(mockFindById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('fails closed when identity lookup is unavailable', async () => {
    mockFindById.mockRejectedValue(new Error('identity store unavailable'));
    const req = makeRequest(jwt.sign({ userId }, jwtSecret));
    const res = makeResponse();
    const next = jest.fn();

    await authenticateToken(req, res as any, next);

    expect(res.statusCode).toBe(503);
    expect(res.body).toMatchObject({ code: 'AUTH_VERIFICATION_UNAVAILABLE' });
    expect(JSON.stringify(res.body)).not.toContain('identity store unavailable');
    expect(next).not.toHaveBeenCalled();
  });

  it('hydrates the active identity and role before allowing a request', async () => {
    const user = { _id: userId, role: 'customer', status: 'active' };
    mockFindById.mockResolvedValue(user);
    const req = makeRequest(jwt.sign({ userId }, jwtSecret));
    const res = makeResponse();
    const next = jest.fn();

    await authenticateToken(req, res as any, next);

    expect(mockRedisGet).toHaveBeenCalledWith(expect.stringMatching(/^blacklist:access:/));
    expect(req.user).toMatchObject({ _id: userId, role: 'customer', id: userId });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([
    { _id: userId, role: 'customer', status: 'suspended' },
    { _id: userId, role: 'customer', status: 'active', isDeleted: true },
  ])('rejects suspended or deleted identities', async (user) => {
    mockFindById.mockResolvedValue(user);
    const req = makeRequest(jwt.sign({ userId }, jwtSecret));
    const res = makeResponse();
    const next = jest.fn();

    await authenticateToken(req, res as any, next);

    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('normalizes delivery role casing and rejects other roles', () => {
    const res = makeResponse();
    const next = jest.fn();

    requireDeliveryRole(makeRequest(undefined, { role: 'DELIVERY' }), res as any, next);
    expect(next).toHaveBeenCalledTimes(1);

    const deniedResponse = makeResponse();
    const deniedNext = jest.fn();
    requireDeliveryRole(makeRequest(undefined, { role: 'customer' }), deniedResponse as any, deniedNext);
    expect(deniedResponse.statusCode).toBe(403);
    expect(deniedNext).not.toHaveBeenCalled();
  });

  it('requires an authenticated admin role for admin-only operations', () => {
    const requireAdmin = requireRole(['admin']);
    const denied = makeResponse();
    const deniedNext = jest.fn();
    requireAdmin(makeRequest(undefined, { role: 'customer' }), denied as any, deniedNext);
    expect(denied.statusCode).toBe(403);
    expect(deniedNext).not.toHaveBeenCalled();

    const allowed = makeResponse();
    const allowedNext = jest.fn();
    requireAdmin(makeRequest(undefined, { role: 'ADMIN' }), allowed as any, allowedNext);
    expect(allowedNext).toHaveBeenCalledTimes(1);
  });
});
