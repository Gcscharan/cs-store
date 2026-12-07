import { logger } from '../../../utils/logger';
import { UserRepository } from "../repositories/UserRepository";
import { CartRepository } from "../repositories/CartRepository";
import { OrderRepository } from "../repositories/OrderRepository";
import { PaymentRepository } from "../repositories/PaymentRepository";
import { NotificationRepository } from "../repositories/NotificationRepository";
import { OtpRepository } from "../repositories/OtpRepository";
import { PendingUserRepository } from "../repositories/PendingUserRepository";
import mongoose from "mongoose";
import { verifyOtp } from "../../security/controllers/otpController";
import * as jwt from "jsonwebtoken";
import { deleteAccountAcrossStores } from "../../identity/services/accountDeletionService";
import { IdentityRepository } from "../../../postgres/identityRepository";

// Token expiry configuration
const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || "24h";
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || "7d";

export interface MobileVerificationData {
  otp: string;
  phone?: string;
  pendingUserId?: string;
}

export interface MobileVerificationResult {
  message: string;
  user: {
    id: string;
    name: string;
    email?: string;
    phone: string;
    role: string;
    isAdmin: boolean;
    addresses: any[];
    isProfileComplete: boolean;
    mobileVerified: boolean;
  };
  accessToken: string;
  refreshToken: string;
}

export interface AccountDeletionResult {
  success: boolean;
  message: string;
  forceLogout: boolean;
  details: {
    cartsDeleted: number;
    ordersAnonymized: number;
    paymentsDeleted: number;
    otpsDeleted: number;
    notificationsDeleted: number;
    userDeleted: boolean;
  };
}

export interface NotificationPreferencesResponse {
  success: boolean;
  preferences: any;
}

export interface NotificationUpdateData {
  preferences?: any;
}

export class UserAccountService {
  private userRepository: UserRepository;
  private cartRepository: CartRepository;
  private orderRepository: OrderRepository;
  private paymentRepository: PaymentRepository;
  private notificationRepository: NotificationRepository;
  private otpRepository: OtpRepository;
  private pendingUserRepository: PendingUserRepository;

  constructor() {
    this.userRepository = new UserRepository();
    this.cartRepository = new CartRepository();
    this.orderRepository = new OrderRepository();
    this.paymentRepository = new PaymentRepository();
    this.notificationRepository = new NotificationRepository();
    this.otpRepository = new OtpRepository();
    this.pendingUserRepository = new PendingUserRepository();
  }

  async verifyMobile(userId: string | null, verificationData: MobileVerificationData): Promise<MobileVerificationResult> {
    try {
      const { otp, phone, pendingUserId } = verificationData;

      if (!otp) {
        throw new Error("OTP is required");
      }

      if (userId) {
        const user = await this.userRepository.findById(userId);
        if (!user) {
          throw new Error("User not found");
        }
        if (!user.phone) {
          throw new Error("User does not have a registered phone");
        }

        const result = await verifyOtp(user.phone, otp, "verification");
        if (!result.valid) {
          throw new Error(result.error || "Invalid OTP");
        }

        user.mobileVerified = true;
        await this.userRepository.save(user);
        await this.otpRepository.deleteMany({ phone: user.phone, type: "verification", isUsed: false });

        const JWT_SECRET = process.env.JWT_SECRET;
        const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
        if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
          throw new Error("Server misconfigured");
        }
        const accessToken = jwt.sign(
          { userId: user._id, email: user.email, role: user.role },
          JWT_SECRET,
          { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
        );
        const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY } as jwt.SignOptions);

        const isProfileComplete = !!(user.name && user.phone);

        return {
          message: "Mobile number verified successfully",
          user: {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isAdmin: user.role === "admin",
            addresses: user.addresses,
            isProfileComplete,
            mobileVerified: true,
          },
          accessToken,
          refreshToken,
        };
      }

      if (!phone) {
        throw new Error("Phone is required for verification");
      }

      const result = await verifyOtp(phone, otp, "verification");
      if (!result.valid) {
        throw new Error(result.error || "Invalid OTP");
      }

      let pendingUser = null as any;
      if (pendingUserId) {
        pendingUser = await this.pendingUserRepository.findOne({ _id: pendingUserId, phone });
      } else {
        pendingUser = await this.pendingUserRepository.findOne({ phone });
      }

      if (!pendingUser) {
        throw new Error("Pending signup not found for this phone");
      }

      const canonicalPhone = String(pendingUser.phone || phone).replace(/\D/g, "");
      const canonicalId = new mongoose.Types.ObjectId();
      const identities = new IdentityRepository();
      await identities.create({
        _id: canonicalId.toHexString(),
        name: pendingUser.name,
        email: pendingUser.email || null,
        phone: canonicalPhone,
        passwordHash: pendingUser.passwordHash,
        role: "customer",
        status: "active",
        mobileVerified: true,
        isProfileComplete: Boolean(pendingUser.name && canonicalPhone),
      });
      const user = new (await import("../../../models/User")).User({
        _id: canonicalId,
        name: pendingUser.name,
        email: pendingUser.email,
        phone: canonicalPhone,
        passwordHash: pendingUser.passwordHash,
        addresses: pendingUser.addresses || [],
        mobileVerified: true,
      });
      try {
        await this.userRepository.save(user);
      } catch (error) {
        await identities.delete(canonicalId.toHexString()).catch(() => undefined);
        throw error;
      }

      await this.pendingUserRepository.deleteOne({ _id: pendingUser._id });
      await this.otpRepository.deleteMany({ phone, type: "verification", isUsed: false });

      const JWT_SECRET = process.env.JWT_SECRET;
      const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
      if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
        throw new Error("Server misconfigured");
      }
      const accessToken = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
      );
      const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY } as jwt.SignOptions);

      const isProfileComplete = !!(user.name && user.phone);

      return {
        message: "Account created and mobile verified successfully",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isAdmin: user.role === "admin",
          addresses: user.addresses,
          isProfileComplete,
          mobileVerified: true,
        },
        accessToken,
        refreshToken,
      };
    } catch (error) {
      logger.error("Error verifying mobile:", error);
      throw error;
    }
  }

  async deleteAccount(userId: string): Promise<AccountDeletionResult> {
    const result = await deleteAccountAcrossStores(userId);
    return {
      success: result.deactivated,
      message: "Account deactivated successfully; financial history preserved.",
      forceLogout: result.deactivated,
      details: {
        cartsDeleted: 0,
        ordersAnonymized: 0,
        paymentsDeleted: 0,
        otpsDeleted: 0,
        notificationsDeleted: 0,
        userDeleted: false,
      },
    };
  }

  async getNotificationPreferences(userId: string): Promise<NotificationPreferencesResponse> {
    try {
      const user = await this.userRepository.findById(userId);
      
      if (!user) {
        return { success: false, preferences: null };
      }

      return {
        success: true,
        preferences: user.notificationPreferences || {
          email: { enabled: true, categories: {} },
          sms: { enabled: false, categories: {} },
          push: { enabled: true, categories: {} },
          whatsapp: { enabled: false, categories: {} },
        },
      };
    } catch (error) {
      logger.error("Error fetching notification preferences:", error);
      throw error;
    }
  }

  async updateNotificationPreferences(userId: string, updateData: NotificationUpdateData): Promise<any> {
    try {
      const user = await this.userRepository.findById(userId);
      
      if (!user) {
        return null;
      }

      const { preferences } = updateData;

      if (preferences) {
        user.notificationPreferences = preferences;
      } else {
        const updatedPreferences = user.notificationPreferences || {
          email: { enabled: true, categories: {} },
          sms: { enabled: false, categories: {} },
          push: { enabled: true, categories: {} },
          whatsapp: { enabled: false, categories: {} },
        };

        for (const channelId in updatedPreferences) {
          const channel = updatedPreferences[channelId];
          if (!channel) continue;

          if (!channel.categories) {
            channel.categories = {};
          }

          for (const categoryKey in channel.categories) {
            const category = channel.categories[categoryKey];
            if (typeof category === "object" && category !== null) {
              if (!category.subcategories) {
                category.subcategories = {};
              }
            }
          }
        }

        user.notificationPreferences = updatedPreferences;
      }

      await this.userRepository.save(user);

      return {
        success: true,
        message: "Notification preferences updated successfully",
        preferences: user.notificationPreferences,
      };
    } catch (error) {
      logger.error("Error updating notification preferences:", error);
      throw error;
    }
  }
}
