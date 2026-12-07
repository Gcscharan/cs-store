import AsyncStorage from '@react-native-async-storage/async-storage';
import { storage } from '../../utils/storage';
import { migrateAuthPersistedState, migrateRootPersistedState } from '../authPersistMigration';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

jest.mock('../../utils/storage', () => ({
  storage: { setItem: jest.fn() },
}));

const asyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const secureStorage = storage as jest.Mocked<typeof storage>;

describe('auth Redux persistence migration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    asyncStorage.getItem.mockResolvedValue(null);
    asyncStorage.setItem.mockResolvedValue();
    asyncStorage.removeItem.mockResolvedValue();
    secureStorage.setItem.mockResolvedValue();
  });

  it('moves legacy tokens to secure storage and removes them from persisted auth state', async () => {
    const migrated = await migrateAuthPersistedState({
      status: 'ACTIVE',
      user: { id: 'user-1' },
      accessToken: 'legacy-access',
      refreshToken: 'legacy-refresh',
    });

    expect(secureStorage.setItem).toHaveBeenNthCalledWith(1, 'accessToken', 'legacy-access');
    expect(secureStorage.setItem).toHaveBeenNthCalledWith(2, 'refreshToken', 'legacy-refresh');
    expect(migrated).toMatchObject({ status: 'LOADING', user: null, accessToken: null, refreshToken: null });
    expect(migrated).not.toHaveProperty('tokens');
    expect(asyncStorage.removeItem).toHaveBeenCalledWith('accessToken');
    expect(asyncStorage.removeItem).toHaveBeenCalledWith('refreshToken');
  });

  it('preserves onboarding-only status without treating it as an app session', async () => {
    const migrated = await migrateAuthPersistedState({
      status: 'GOOGLE_AUTH_ONLY',
      user: { id: 'onboarding-user' },
      accessToken: null,
      refreshToken: null,
    });

    expect(migrated.status).toBe('GOOGLE_AUTH_ONLY');
    expect(migrated.user).toEqual({ id: 'onboarding-user' });
    expect(secureStorage.setItem).not.toHaveBeenCalled();
  });

  it('scrubs tokens from historical auth and duplicated root snapshots', async () => {
    asyncStorage.getItem.mockImplementation(async (key) => {
      if (key === 'persist:auth') {
        return JSON.stringify({
          accessToken: JSON.stringify('old-access'),
          refreshToken: JSON.stringify('old-refresh'),
          status: JSON.stringify('ACTIVE'),
        });
      }
      if (key === 'persist:root') {
        return JSON.stringify({
          auth: JSON.stringify({ accessToken: 'root-access', refreshToken: 'root-refresh' }),
          cart: JSON.stringify({ items: [] }),
        });
      }
      return null;
    });

    await migrateAuthPersistedState({ accessToken: 'old-access', refreshToken: 'old-refresh', status: 'ACTIVE' });
    await migrateRootPersistedState({ auth: { accessToken: 'root-access', refreshToken: 'root-refresh' } });

    const authWrite = asyncStorage.setItem.mock.calls.find(([key]) => key === 'persist:auth');
    const rootWrite = asyncStorage.setItem.mock.calls.find(([key]) => key === 'persist:root');
    expect(JSON.stringify(JSON.parse(authWrite?.[1] ?? '{}'))).not.toContain('old-access');
    expect(JSON.stringify(JSON.parse(authWrite?.[1] ?? '{}'))).not.toContain('old-refresh');
    const persistedRoot = JSON.parse(rootWrite?.[1] ?? '{}');
    expect(JSON.stringify(persistedRoot)).not.toContain('root-access');
    expect(JSON.stringify(persistedRoot)).not.toContain('root-refresh');
    expect(persistedRoot.cart).toBe(JSON.stringify({ items: [] }));
  });

  it('drops duplicated root auth state while retaining non-auth persisted data', async () => {
    const migrated = await migrateRootPersistedState({
      auth: { status: 'ACTIVE', accessToken: 'root-access', refreshToken: 'root-refresh' },
      cart: { items: [{ id: 'product-1' }] },
    });

    expect(migrated).toEqual({ cart: { items: [{ id: 'product-1' }] } });
    expect(secureStorage.setItem).toHaveBeenCalledWith('accessToken', 'root-access');
    expect(secureStorage.setItem).toHaveBeenCalledWith('refreshToken', 'root-refresh');
  });
});
