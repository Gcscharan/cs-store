import AsyncStorage from '@react-native-async-storage/async-storage';
import { storage } from '../utils/storage';

const cleanSerializedAuth = (value: unknown): unknown => {
  if (!value || typeof value !== 'object') return value;
  const state: any = { ...(value as Record<string, unknown>) };
  delete state.accessToken;
  delete state.refreshToken;
  if (state.tokens && typeof state.tokens === 'object') {
    state.tokens = { ...state.tokens };
    delete state.tokens.accessToken;
    delete state.tokens.refreshToken;
    if (Object.keys(state.tokens).length === 0) delete state.tokens;
  }
  return state;
};

async function removeSerializedTokens(key: string): Promise<void> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return;
  try {
    const persisted = JSON.parse(raw);
    if (!persisted || typeof persisted !== 'object') {
      await AsyncStorage.removeItem(key);
      return;
    }

    if (key === 'persist:root' && typeof persisted.auth === 'string') {
      try {
        persisted.auth = JSON.stringify(cleanSerializedAuth(JSON.parse(persisted.auth)));
      } catch {
        delete persisted.auth;
      }
    }
    const sanitized = cleanSerializedAuth(persisted) as Record<string, unknown>;
    await AsyncStorage.setItem(key, JSON.stringify(sanitized));
  } catch {
    // An unparseable persisted snapshot is safer removed than retained with a
    // possible plaintext credential. Cart data is re-creatable from the API.
    await AsyncStorage.removeItem(key);
  }
}

export async function migrateAuthPersistedState(state: any): Promise<any> {
  if (!state || typeof state !== 'object') return state;

  const accessToken = state.accessToken ?? state.tokens?.accessToken ?? null;
  const refreshToken = state.refreshToken ?? state.tokens?.refreshToken ?? null;
  if (accessToken) await storage.setItem('accessToken', accessToken);
  if (refreshToken) await storage.setItem('refreshToken', refreshToken);

  await removeSerializedTokens('persist:auth');
  await AsyncStorage.removeItem('accessToken');
  await AsyncStorage.removeItem('refreshToken');

  const migrated: any = {
    ...state,
    status: accessToken
      ? 'LOADING'
      : state.status === 'GOOGLE_AUTH_ONLY'
        ? 'GOOGLE_AUTH_ONLY'
        : 'UNAUTHENTICATED',
    user: state.status === 'GOOGLE_AUTH_ONLY' ? state.user : null,
    accessToken: null,
    refreshToken: null,
  };
  delete migrated.tokens;
  return migrated;
}

export async function migrateRootPersistedState(state: any): Promise<any> {
  if (!state || typeof state !== 'object') return state;
  const migratedAuth = state.auth ? await migrateAuthPersistedState(state.auth) : null;
  await removeSerializedTokens('persist:root');
  const sanitized = { ...state };
  delete sanitized.auth;
  if (migratedAuth?.status === 'GOOGLE_AUTH_ONLY') sanitized.auth = migratedAuth;
  return sanitized;
}
