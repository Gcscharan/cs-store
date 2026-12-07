import { createApi, BaseQueryFn } from '@reduxjs/toolkit/query/react';
import { Platform } from 'react-native';
import { axiosBaseQuery, AxiosBaseQueryError } from './axiosBaseQuery';
import * as Device from 'expo-device';
import { storage } from '../utils/storage';
import axios from 'axios';

// After this change run: npx expo start -c
// IMPORTANT: Device and laptop must be on same WiFi for local IP to work
const getRawUrl = (): string => {
  const normalizeUrl = (value: string): string => {
    let v = value.trim();
    const wrapped =
      (v.startsWith('`') && v.endsWith('`')) ||
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"));
    if (wrapped) v = v.slice(1, -1).trim();
    v = v.replace(/^[`'"]+/, '').replace(/[`'"]+$/, '').trim();
    return v;
  };

  const envUrlRaw = process.env.EXPO_PUBLIC_API_URL;
  const envUrl = envUrlRaw ? normalizeUrl(envUrlRaw) : '';
  
  // If explicit URL provided, use it
  if (envUrl) {
    if (__DEV__) console.log('[API] Using configured endpoint', { isDevice: Device?.isDevice, platform: Platform?.OS });
    return envUrl;
  }

  // No explicit URL. In production builds this is a fatal misconfiguration —
  // never silently fall back to a developer machine hostname.
  if (!__DEV__) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not set. Production builds must define the API base URL.'
    );
  }

  // Dev-only fallback: .local hostname (mDNS) is more stable across IP changes.
  const hostname = 'GCSCharans-MacBook-Air.local';
  const fallbackUrl = `http://${hostname}:5002/api`;
  
  if (__DEV__) console.log('[API] Using development fallback endpoint', { isDevice: Device?.isDevice, platform: Platform?.OS });
  return fallbackUrl;
};

export const BASE_URL = getRawUrl();

const baseQuery = axiosBaseQuery({ baseUrl: BASE_URL });

const baseQueryWithReauth: BaseQueryFn<
  any,
  unknown,
  AxiosBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // Try to get a new token
    if (__DEV__) console.log('[Auth] 401 detected; attempting token refresh');
    
    try {
      const refreshToken = await storage.getItem('refreshToken');
      
      if (refreshToken) {
        // We use a clean axios instance for the refresh call to avoid circular 401s
        const refreshResult = await axios.post(`${BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        if (refreshResult.data && refreshResult.data.accessToken) {
          if (__DEV__) console.log('[Auth] Token refreshed successfully');
          
          const { accessToken, refreshToken: newRefreshToken } = refreshResult.data;
          
          // Store new tokens
          await storage.setItem('accessToken', accessToken);
          if (newRefreshToken) {
            await storage.setItem('refreshToken', newRefreshToken);
          }

          // Update Redux state
          api.dispatch({ type: 'auth/setTokens', payload: { accessToken, refreshToken: newRefreshToken || refreshToken } });

          // Retry the initial query
          result = await baseQuery(args, api, extraOptions);
        } else {
          console.warn('❌ [Auth] Refresh failed: No token in response');
          await storage.removeItem('accessToken');
          await storage.removeItem('refreshToken');
          api.dispatch({ type: 'auth/logout' });
        }
      } else {
        console.log('🔐 [Auth] No refresh token available, logging out');
        await storage.removeItem('accessToken');
        api.dispatch({ type: 'auth/logout' });
      }
    } catch (refreshError) {
      // Axios errors may include request config/body, including the submitted refresh token.
      console.error('[Auth] Token refresh failed', refreshError instanceof Error ? refreshError.name : 'UnknownError');
      await storage.removeItem('accessToken');
      await storage.removeItem('refreshToken');
      api.dispatch({ type: 'auth/logout' });
    }
  }

  return result;
};

/**
 * RTK Query base API configuration
 * All API endpoints will be injected here
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  // Performance Optimization: Cache rules
  keepUnusedDataFor: 60,
  refetchOnFocus: false,
  refetchOnReconnect: false,
  refetchOnMountOrArgChange: false,
  tagTypes: [
    'Products',
    'Product',
    'Categories',
    'Cart',
    'Orders',
    'Order',
    'Addresses',
    'Profile',
    'Notifications',
    'DeliveryOrders',
    'DeliveryBoys',
    'DeliveryPartners',
    'Reviews',
    'Coupons',
    'Users',
    'Clusters',
    'RecentRoutes',
    'AdminRoutes',
    'AdminSettings',
    'Pincode',
    'Earnings',
    'SupportRequests',
    'Wishlist',
  ],
  endpoints: () => ({}),
});
