const mockNotifications = {
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addPushTokenListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
};

jest.mock('expo-notifications', () => mockNotifications);
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

const mockUpdateInitiate = jest.fn((payload) => ({ type: 'profile/updatePushToken', payload }));
const mockRemoveInitiate = jest.fn((payload) => ({ type: 'profile/removePushToken', payload }));
jest.mock('../../api/profileApi', () => ({
  profileApi: {
    endpoints: {
      updatePushToken: { initiate: (...args: any[]) => mockUpdateInitiate(...args) },
      removePushToken: { initiate: (...args: any[]) => mockRemoveInitiate(...args) },
    },
  },
}));

const mockStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};
jest.mock('../storage', () => ({ storage: mockStorage }));

const mockDispatch = jest.fn();
jest.mock('../../store', () => ({
  store: {
    getState: () => ({ auth: { status: 'ACTIVE' } }),
    dispatch: (...args: any[]) => mockDispatch(...args),
  },
}));

jest.mock('../notificationDeepLink', () => ({ navigateFromNotification: jest.fn() }));

import { ExpoPushNotificationService } from '../ExpoPushNotificationService';

describe('ExpoPushNotificationService consent and token lifecycle', () => {
  let rotatedTokenListener: ((token: { data: string }) => void) | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    rotatedTokenListener = undefined;
    mockNotifications.setNotificationChannelAsync.mockResolvedValue(undefined);
    mockNotifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockNotifications.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockNotifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[current-device]' });
    mockNotifications.addPushTokenListener.mockImplementation((listener) => {
      rotatedTokenListener = listener;
      return { remove: jest.fn() };
    });
    mockDispatch.mockReturnValue({ unwrap: jest.fn().mockResolvedValue(undefined) });
  });

  it('registers the device token only when explicitly invoked by the opt-in flow and saves it to the user profile', async () => {
    const token = await ExpoPushNotificationService.registerForPushNotificationsAsync();

    expect(token).toBe('ExponentPushToken[current-device]');
    expect(mockNotifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockNotifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(1);
    expect(mockUpdateInitiate).toHaveBeenCalledWith({
      pushToken: 'ExponentPushToken[current-device]',
      platform: 'ios',
    });
  });

  it('does not prompt or register when the OS permission is denied', async () => {
    mockNotifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
    mockNotifications.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });

    await expect(ExpoPushNotificationService.registerForPushNotificationsAsync()).resolves.toBeUndefined();
    expect(mockNotifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(mockUpdateInitiate).not.toHaveBeenCalled();
  });

  it('saves rotated tokens only when the app has persisted push consent', async () => {
    mockStorage.getItem.mockResolvedValue('true');
    ExpoPushNotificationService.addNotificationListeners();
    rotatedTokenListener?.({ data: 'ExponentPushToken[rotated]' });
    await Promise.resolve();
    await Promise.resolve();
    expect(mockUpdateInitiate).toHaveBeenCalledWith({
      pushToken: 'ExponentPushToken[rotated]',
      platform: 'ios',
    });

    jest.clearAllMocks();
    mockStorage.getItem.mockResolvedValue(null);
    ExpoPushNotificationService.addNotificationListeners();
    rotatedTokenListener?.({ data: 'ExponentPushToken[not-consented]' });
    await Promise.resolve();
    await Promise.resolve();
    expect(mockUpdateInitiate).not.toHaveBeenCalled();
  });

  it('removes only the current device token and clears consent when push is disabled', async () => {
    await ExpoPushNotificationService.setPushConsent(true);
    await ExpoPushNotificationService.removeTokenFromBackend();

    expect(mockRemoveInitiate).toHaveBeenCalledWith({ pushToken: 'ExponentPushToken[current-device]' });
    expect(mockRemoveInitiate).not.toHaveBeenCalledWith({});
    expect(mockStorage.removeItem).toHaveBeenCalledWith('notification.pushConsent');
  });

  it('skips backend remove-all when the current device token is unavailable, but clears consent', async () => {
    mockNotifications.getExpoPushTokenAsync.mockRejectedValue(new Error('no device token'));

    await ExpoPushNotificationService.removeTokenFromBackend();

    expect(mockRemoveInitiate).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockStorage.removeItem).toHaveBeenCalledWith('notification.pushConsent');
  });
});
