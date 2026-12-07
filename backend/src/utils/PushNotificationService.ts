import fetch from 'node-fetch';
import { logger } from './logger';
import { User } from '../models/User';

export interface PushNotificationPayload {
  to: string;
  title: string;
  body: string;
  data?: any;
  sound?: 'default' | null;
  priority?: 'default' | 'normal' | 'high';
  channelId?: string;
}

export class PushNotificationService {
  private static EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

  /**
   * Send a push notification to a specific user
   */
  static async sendToUser(userId: string, title: string, body: string, data?: any) {
    try {
      const user = await User.findById(userId).select('expoPushToken notificationPreferences');
      if (!user || !user.expoPushToken) {
        logger.debug('Push notification skipped because the recipient has no registered token');
        return;
      }

      // Check if user has push notifications enabled for "myOrders" category
      const pushEnabled = user.notificationPreferences?.push?.enabled !== false;
      const myOrdersEnabled = user.notificationPreferences?.push?.categories?.myOrders !== false;

      if (!pushEnabled || !myOrdersEnabled) {
        logger.debug('Push notification skipped because recipient preferences disable this category');
        return;
      }

      await this.sendExpoNotification({
        to: user.expoPushToken,
        title,
        body,
        data,
      });
    } catch (error) {
      logger.error('Push notification dispatch failed', {
        errorClass: error instanceof Error ? error.name : 'UnknownError',
      });
    }
  }

  /**
   * Internal method to send notification via Expo API
   */
  private static async sendExpoNotification(payload: PushNotificationPayload) {
    try {
      const response = await fetch(this.EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      await response.json();
      
      if (response.ok) {
        logger.info('Push notification provider accepted the request');
      } else {
        logger.error('Push notification provider rejected the request', {
          status: response.status,
        });
      }
    } catch (error) {
      logger.error('Push notification transport failed', {
        errorClass: error instanceof Error ? error.name : 'UnknownError',
      });
    }
  }
}
