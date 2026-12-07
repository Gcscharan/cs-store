import { renderHook, waitFor } from '@testing-library/react-native';
import { storage } from '../../utils/storage';
import { useAuthBootstrap } from '../useAuthBootstrap';

const mockDispatch = jest.fn();

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: () => 'LOADING',
}));

jest.mock('../../utils/storage', () => ({
  storage: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));

jest.mock('../../api/baseApi', () => ({ BASE_URL: 'https://api.example.test' }));
jest.mock('../../store/slices/authSlice', () => ({
  logout: () => ({ type: 'auth/logout' }),
  setStatus: (payload: string) => ({ type: 'auth/setStatus', payload }),
  setUser: (payload: unknown) => ({ type: 'auth/setUser', payload }),
  setTokens: (payload: unknown) => ({ type: 'auth/setTokens', payload }),
}));

const mockedStorage = storage as jest.Mocked<typeof storage>;

describe('useAuthBootstrap session rejection handling', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedStorage.getItem.mockResolvedValue('saved-access-token');
    mockedStorage.setItem.mockResolvedValue();
    mockedStorage.removeItem.mockResolvedValue();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it.each([401, 403])('clears credentials after an explicit %i response', async (status) => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status }) as typeof fetch;

    renderHook(() => useAuthBootstrap());

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'auth/logout' });
    });

    expect(mockedStorage.removeItem).toHaveBeenCalledWith('accessToken');
    expect(mockedStorage.removeItem).toHaveBeenCalledWith('refreshToken');
  });

  it('preserves credentials after a server error', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 }) as typeof fetch;

    renderHook(() => useAuthBootstrap());

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'auth/setStatus',
        payload: 'UNAUTHENTICATED',
      });
    });

    expect(mockedStorage.removeItem).not.toHaveBeenCalled();
  });

  it('preserves credentials after a network error', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network unavailable')) as typeof fetch;

    renderHook(() => useAuthBootstrap());

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'auth/setStatus',
        payload: 'UNAUTHENTICATED',
      });
    });

    expect(mockedStorage.removeItem).not.toHaveBeenCalled();
  });

  it('refreshes an expired access token and restores the session', async () => {
    mockedStorage.getItem.mockImplementation(async (key) =>
      key === 'accessToken' ? 'expired-access' : 'valid-refresh'
    );
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ accessToken: 'new-access', refreshToken: 'new-refresh' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user: { id: 'customer-1' } }),
      });
    global.fetch = fetchMock as typeof fetch;

    renderHook(() => useAuthBootstrap());

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'auth/setStatus', payload: 'ACTIVE' });
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(mockedStorage.setItem).toHaveBeenCalledWith('accessToken', 'new-access');
    expect(mockedStorage.setItem).toHaveBeenCalledWith('refreshToken', 'new-refresh');
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'auth/setTokens',
      payload: { accessToken: 'new-access', refreshToken: 'new-refresh' },
    });
  });

  it('preserves both tokens when refresh is temporarily unavailable', async () => {
    mockedStorage.getItem.mockImplementation(async (key) =>
      key === 'accessToken' ? 'expired-access' : 'valid-refresh'
    );
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: false, status: 503 }) as typeof fetch;

    renderHook(() => useAuthBootstrap());

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'auth/setStatus',
        payload: 'UNAUTHENTICATED',
      });
    });

    expect(mockedStorage.removeItem).not.toHaveBeenCalled();
  });
});
