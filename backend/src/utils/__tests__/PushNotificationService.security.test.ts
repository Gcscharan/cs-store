const mockFetch = jest.fn();
jest.mock('node-fetch', () => ({ __esModule: true, default: (...args: any[]) => mockFetch(...args) }));

const mockFindById = jest.fn();
jest.mock('../../models/User', () => ({ User: { findById: (...args: any[]) => mockFindById(...args) } }));

const mockLogger = { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() };
jest.mock('../logger', () => ({ logger: mockLogger }));

import { PushNotificationService } from '../PushNotificationService';

describe('PushNotificationService privacy and consent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not contact Expo or log user/token/provider payload when the recipient opted out', async () => {
    const userId = 'user-private-123';
    const expoToken = 'ExponentPushToken[private-token]';
    mockFindById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        expoPushToken: expoToken,
        notificationPreferences: { push: { enabled: false } },
      }),
    });

    await PushNotificationService.sendToUser(userId, 'Title', 'Body');

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockLogger.debug).toHaveBeenCalledWith('Push notification skipped because recipient preferences disable this category');
    const allLogs = JSON.stringify([mockLogger.debug.mock.calls, mockLogger.info.mock.calls, mockLogger.warn.mock.calls, mockLogger.error.mock.calls]);
    expect(allLogs).not.toContain(userId);
    expect(allLogs).not.toContain(expoToken);
  });

  it('logs only provider status on rejection and excludes recipient token and response body', async () => {
    const userId = 'user-private-456';
    const expoToken = 'ExponentPushToken[secret-device]';
    const providerBody = { details: 'private gateway payload', token: expoToken };
    mockFindById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ expoPushToken: expoToken }),
    });
    mockFetch.mockResolvedValue({ ok: false, status: 429, json: async () => providerBody });

    await PushNotificationService.sendToUser(userId, 'Title', 'Body');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockLogger.error).toHaveBeenCalledWith('Push notification provider rejected the request', { status: 429 });
    const allLogs = JSON.stringify([mockLogger.debug.mock.calls, mockLogger.info.mock.calls, mockLogger.warn.mock.calls, mockLogger.error.mock.calls]);
    expect(allLogs).not.toContain(userId);
    expect(allLogs).not.toContain(expoToken);
    expect(allLogs).not.toContain('private gateway payload');
  });
});
