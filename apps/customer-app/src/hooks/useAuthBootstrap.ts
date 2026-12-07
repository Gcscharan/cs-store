import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../store';
import { storage } from '../utils/storage';
import { logout, setStatus, setUser, setTokens } from '../store/slices/authSlice';
import { BASE_URL } from '../api/baseApi';

type SessionTokens = { accessToken: string; refreshToken?: string | null };

async function refreshSession(refreshToken: string): Promise<{ tokens: SessionTokens | null; rejected: boolean }> {
  const response = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) return { tokens: null, rejected: response.status === 401 || response.status === 403 };

  const payload = await response.json();
  const tokens = payload?.data ?? payload;
  if (typeof tokens?.accessToken !== 'string' || !tokens.accessToken) return { tokens: null, rejected: false };
  return {
    rejected: false,
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: typeof tokens.refreshToken === 'string' ? tokens.refreshToken : refreshToken,
    },
  };
}

async function getProfile(accessToken: string): Promise<Response> {
  return fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export const useAuthBootstrap = () => {
  const dispatch = useDispatch<AppDispatch>();
  const status = useSelector((state: RootState) => state.auth.status);
  const initialStatus = useRef(status);

  useEffect(() => {
    if (initialStatus.current === 'GOOGLE_AUTH_ONLY') return;
    let cancelled = false;

    const runWhenIdle = (cb: () => void): number => {
      const ric = (globalThis as any).requestIdleCallback as undefined | ((fn: () => void) => number);
      return typeof ric === 'function' ? ric(cb) : setTimeout(cb, 0) as unknown as number;
    };

    const cancelIdle = (id: number) => {
      const cancelRic = (globalThis as any).cancelIdleCallback as undefined | ((handle: number) => void);
      if (typeof cancelRic === 'function') cancelRic(id);
      else clearTimeout(id as unknown as any);
    };

    const setStatusIfActive = (next: 'LOADING' | 'UNAUTHENTICATED' | 'ACTIVE') => {
      if (!cancelled) dispatch(setStatus(next));
    };

    const rejectSession = async () => {
      await storage.removeItem('accessToken');
      await storage.removeItem('refreshToken');
      if (!cancelled) dispatch(logout());
    };

    const bootstrap = async () => {
      try {
        // A Google-only onboarding session has not created an app account yet.
        let accessToken = await storage.getItem('accessToken');
        let refreshToken = await storage.getItem('refreshToken');
        if (cancelled) return;

        if (!accessToken && !refreshToken) {
          setStatusIfActive('UNAUTHENTICATED');
          return;
        }

        let response: Response | null = accessToken ? await getProfile(accessToken) : null;
        if (cancelled) return;

        // An expired access token may be renewed using the stored refresh token.
        if (response?.status === 401 && refreshToken) {
          const refreshResult = await refreshSession(refreshToken);
          if (cancelled) return;
          if (refreshResult.rejected) {
            await rejectSession();
            return;
          }
          if (refreshResult.tokens) {
            const refreshed = refreshResult.tokens;
            accessToken = refreshed.accessToken;
            refreshToken = refreshed.refreshToken || refreshToken;
            await storage.setItem('accessToken', accessToken);
            await storage.setItem('refreshToken', refreshToken);
            response = await getProfile(accessToken);
          } else {
            setStatusIfActive('UNAUTHENTICATED');
            return;
          }
        } else if (!response && refreshToken) {
          const refreshResult = await refreshSession(refreshToken);
          if (cancelled) return;
          if (refreshResult.rejected) {
            await rejectSession();
            return;
          }
          if (refreshResult.tokens) {
            const refreshed = refreshResult.tokens;
            accessToken = refreshed.accessToken;
            refreshToken = refreshed.refreshToken || refreshToken;
            await storage.setItem('accessToken', accessToken);
            await storage.setItem('refreshToken', refreshToken);
            response = await getProfile(accessToken);
          } else {
            setStatusIfActive('UNAUTHENTICATED');
            return;
          }
        }
        if (cancelled) return;

        if (response?.ok) {
          const payload = await response.json();
          const user = payload?.user ?? payload?.data?.user;
          if (user && accessToken) {
            dispatch(setTokens({ accessToken, refreshToken }));
            dispatch(setUser(user));
            dispatch(setStatus('ACTIVE'));
            return;
          }
          // Preserve credentials for an unexpected success shape so a later
          // bootstrap can retry rather than silently deleting a valid session.
          setStatusIfActive('UNAUTHENTICATED');
          return;
        }

        if (response?.status === 401 || response?.status === 403) {
          await rejectSession();
          return;
        }

        // Network/5xx/unexpected refresh failures do not prove the credentials
        // are invalid. Retain SecureStore values for a future retry.
        setStatusIfActive('UNAUTHENTICATED');
      } catch {
        setStatusIfActive('UNAUTHENTICATED');
      }
    };

    setStatusIfActive('LOADING');
    const idleId = runWhenIdle(() => {
      if (!cancelled) void bootstrap();
    });

    return () => {
      cancelled = true;
      cancelIdle(idleId);
    };
  }, [dispatch]);
};
