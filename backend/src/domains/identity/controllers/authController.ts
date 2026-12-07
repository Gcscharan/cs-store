import { resolveVerifiedGoogleAccount } from "../../../postgres/oauthAccountService";
import { IdentityRepository } from "../../../postgres/identityRepository";
import { deleteAccountAcrossStores } from "../services/accountDeletionService";
import { logger } from '../../../utils/logger';
import { Request, Response } from "express";
import * as jwt from "jsonwebtoken";
import * as bcrypt from "bcryptjs";
import * as passport from "passport";
import { User, IOAuthProvider } from "../../../models/User";
import { findPincodeRecord } from "../../../services/pincodeStore";
import { createError } from "../../../middleware/errorHandler";
import Otp from "../../../models/Otp";
import { generateOTP, sendSMS, validatePhoneNumber } from "../../../utils/sms";
import { sendEmailOTP } from "../../../utils/sendEmailOTP";
import { publish } from "../../events/eventBus";
import { createAccountNewLoginEvent, createAccountPasswordChangedEvent } from "../../events/account.events";
import mongoose from "mongoose";
import { safeDoc } from "../../../utils/safeDoc";
import { sanitizeUser, toSafeUserResponse } from "../../../utils/sanitizeUser";
import { OAuth2Client } from "google-auth-library";

const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET as string;

// Token expiry configuration
const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || "24h";
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || "7d";

/** Log only non-sensitive error metadata; exception messages can contain identity or request data. */
const logAuthError = (event: string, error: unknown): void => {
  const candidate = error as { name?: unknown; code?: unknown } | null;
  const details: Record<string, string | number> = {};
  if (typeof candidate?.name === "string") details.errorName = candidate.name;
  if (typeof candidate?.code === "string" || typeof candidate?.code === "number") {
    details.errorCode = candidate.code;
  }
  logger.error(event, details);
};

const tokenTtlSeconds = (token: string, fallbackSeconds: number): number => {
  const decoded = jwt.decode(token) as { exp?: number } | null;
  if (!decoded || typeof decoded.exp !== "number") return fallbackSeconds;
  return Math.max(1, Math.ceil(decoded.exp - Date.now() / 1000));
};

const accountAccessError = (user: any): { status: number; error: string; message: string } | null => {
  if (user?.isDeleted || user?.deletedAt) {
    return { status: 403, error: "ACCOUNT_DELETED", message: "This account has been deactivated. Please contact support." };
  }
  if (user?.status === "suspended") {
    return { status: 403, error: "ACCOUNT_SUSPENDED", message: "This account has been suspended. Please contact support." };
  }
  if (user?.status === "pending") {
    return { status: 403, error: "ACCOUNT_PENDING", message: "This account is pending verification. Please complete registration first." };
  }
  return null;
};

/** Create the canonical PostgreSQL identity first and share its 24-hex ID with Mongo business records. */
const createRegisteredUser = async (input: Record<string, any>, addresses: any[] = []): Promise<any> => {
  const identities = new IdentityRepository();
  const phone = String(input.phone || "").replace(/\D/g, "");
  const existingByPhone = await identities.findByPhone(phone);
  if (existingByPhone) throw Object.assign(new Error("Account already exists"), { code: 11000 });
  if (input.email) {
    const existingByEmail = await identities.findByEmail(String(input.email));
    if (existingByEmail) throw Object.assign(new Error("Account already exists"), { code: 11000 });
  }

  const id = new mongoose.Types.ObjectId();
  // User.referralCode has a sparse unique index. Explicitly assign every new
  // identity a stable code so the schema's default null does not collide with
  // the existing legacy null entry when another account signs up.
  const referralCode = `VS${id.toHexString().toUpperCase()}`;
  await identities.create({
    _id: id.toHexString(),
    name: input.name,
    phone,
    email: input.email || null,
    avatar: input.avatar || null,
    role: "customer",
    status: "active",
    mobileVerified: true,
    isProfileComplete: true,
    referralCode,
  });
  try {
    const googleIdentity = Array.isArray(input.oauthProviders)
      ? input.oauthProviders.find((provider: any) => provider?.provider === "google" && provider?.providerId)
      : null;
    if (googleIdentity) {
      await identities.linkOAuth(id.toHexString(), "google", String(googleIdentity.providerId));
    }
    const user = new User({ ...input, _id: id, phone, addresses, role: "customer", mobileVerified: true, referralCode });
    await user.save();
    return user;
  } catch (error) {
    // Compensate only the newly-created PG identity; no Mongo profile was committed.
    await identities.delete(id.toHexString()).catch(() => undefined);
    throw error;
  }
};

export const signup = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    // FIX: accept both name and fullName from the frontend safely
    const { fullName, name: rawName, phone, email, addresses } = req.body;
    const name = rawName || fullName;

    // Validate required fields (password no longer required - OTP/Google OAuth only)
    if (!name || !phone) {
      res.status(400).json({
        message: "Name and phone are required for registration",
      });
      return;
    }

    // Validate phone number format for Indian mobile numbers
    if (!/^[6-9]\d{9}$/.test(phone)) {
      res.status(400).json({
        message:
          "Invalid phone number format. Please enter a valid 10-digit mobile number starting with 6-9.",
      });
      return;
    }

    // The customer clients verify a signup OTP before calling /signup. Require
    // that single-use proof here too, so a direct request cannot create a
    // customer record while bypassing phone verification.
    const verifiedSignupOtp = await Otp.findOne({
      phone: String(phone).replace(/\D/g, ""),
      type: "signup",
      isUsed: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });
    if (!verifiedSignupOtp) {
      return res.status(409).json({
        error: "PHONE_VERIFICATION_REQUIRED",
        message: "Verify the phone number with a signup OTP before creating the account.",
      });
    }

    // Validate pincode in default address (only if addresses are provided)
    if (addresses && addresses.length > 0) {
      const defaultAddress = addresses.find((addr: any) => addr.isDefault);
      if (defaultAddress) {
        const pincodeExists = await findPincodeRecord(defaultAddress.pincode);
        if (!pincodeExists) {
          res.status(400).json({ message: "Unable to deliver to this location." });
          return;
        }
      }
    }

    // Check if user already exists with this phone number
    const existingUserByPhone = await User.findOne({ phone });
    if (existingUserByPhone) {
      res.status(400).json({ message: "Phone number already exists" });
      return;
    }

    // Check if user already exists with this email (if email provided)
    if (email) {
      const existingUserByEmail = await User.findOne({ email });
      if (existingUserByEmail) {
        res.status(400).json({ message: "Email already exists" });
        return;
      }
    }

    // Create user directly (no password - OTP/Google OAuth only)
    // Email is optional - only required for delivery partners/admins
    const user = await createRegisteredUser({
      name,
      phone,
      email: email || undefined, // Optional email field
    }, addresses || []);

    // Generate JWT tokens (same as login flow)
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);

    return res.status(201).json({
      message: "User created successfully",
      user: toSafeUserResponse(user),
      accessToken,
      refreshToken,
      token: accessToken,
    });
  } catch (error) {
    logAuthError("Signup failed", error);
    res.status(500).json({ error: "Registration failed" });
    return;
  }
};

export const verifyOnboardingOtp = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ error: "Phone and OTP are required" });
    }

    const cleanedPhone = String(phone).replace(/\D/g, "");

    const otpRecord = await Otp.findOne({
      phone: cleanedPhone,
      type: "signup",
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    if (otpRecord.attempts >= 3) {
      return res.status(400).json({
        error: "Maximum OTP attempts exceeded. Please request a new OTP.",
      });
    }

    if (otpRecord.otp !== String(otp).trim()) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return res.status(400).json({
        error: `Invalid OTP. ${3 - otpRecord.attempts} attempts remaining.`,
      });
    }

    return res.json({ verified: true });
  } catch (error) {
    logAuthError("Onboarding OTP verification failed", error);
    return res.status(500).json({ error: "Failed to verify OTP" });
  }
};

export const completeOnboarding = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const googleClaims = (req as any).googleAuthOnly as
      | { name?: string; avatar?: string; providerId?: string }
      | undefined;

    const { fullName, name, phone, otp } = req.body;
    const nextName = String(name || fullName || "").trim();
    const nextPhone = String(phone || "").replace(/\D/g, "");
    const nextOtp = String(otp || "").trim();

    if (!nextName || nextName.length < 2) {
      return res.status(400).json({ message: "Full name is required" });
    }

    if (!/^[6-9]\d{9}$/.test(nextPhone)) {
      return res.status(400).json({ message: "Invalid phone number format" });
    }

    if (!/^[0-9]{6}$/.test(nextOtp)) {
      return res.status(400).json({ message: "Invalid OTP format" });
    }

    const existingUserByPhone = await User.findOne({ phone: nextPhone });

    if (existingUserByPhone) {
      const accessError = accountAccessError(existingUserByPhone);
      if (accessError) {
        return res.status(accessError.status).json({ error: accessError.error, message: accessError.message });
      }
    }

    // Existing accounts require possession of the phone as well as the Google
    // onboarding session. The existing-user OTP is the same login OTP issued by
    // /send-otp; never turn a phone-number match alone into an active session.
    const otpRecord = await Otp.findOne({
      phone: nextPhone,
      type: existingUserByPhone ? "login" : "signup",
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      if (existingUserByPhone) {
        return res.status(409).json({
          error: "PHONE_VERIFICATION_REQUIRED",
          message: "Verify the phone number with a login OTP before signing into this account.",
        });
      }
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    if (otpRecord.attempts >= 3) {
      return res.status(400).json({
        error: "OTP_ATTEMPTS_EXCEEDED",
        message: "Maximum OTP attempts exceeded. Please request a new OTP.",
      });
    }

    if (otpRecord.otp !== nextOtp) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return res.status(400).json({
        error: "INVALID_OTP",
        message: `Invalid OTP. ${3 - otpRecord.attempts} attempts remaining.`,
      });
    }

    otpRecord.isUsed = true;
    await otpRecord.save();

    if (existingUserByPhone) {
      const accessToken = jwt.sign(
        { userId: existingUserByPhone._id, phone: existingUserByPhone.phone, role: existingUserByPhone.role },
        JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
      );
      const refreshToken = jwt.sign({ userId: existingUserByPhone._id }, JWT_REFRESH_SECRET, {
        expiresIn: REFRESH_TOKEN_EXPIRY,
      } as jwt.SignOptions);

      const resolvedName = String((existingUserByPhone as any).name || (existingUserByPhone as any).fullName || "").trim();
      const resolvedPhoneRaw = String((existingUserByPhone as any).phone || "");
      const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
      const resolvedPhone10 =
        resolvedPhoneDigits.length >= 10
          ? resolvedPhoneDigits.slice(-10)
          : resolvedPhoneDigits;
      const profileCompleted =
        resolvedName.length > 0 && /^[6-9]\d{9}$/.test(resolvedPhone10);

      return res.json({
        authState: "ACTIVE",
        profileCompleted,
        user: {
          ...toSafeUserResponse(existingUserByPhone),
          profileCompleted,
          isProfileComplete: profileCompleted,
        },
        accessToken,
        refreshToken,
        token: accessToken,
      });
    }

    logger.info("[AUTH] Creating user after OTP verification");
    const newUser = await createRegisteredUser({
      name: nextName,
      phone: nextPhone,
      avatar: googleClaims?.avatar || undefined,
      oauthProviders: googleClaims?.providerId
        ? [{ provider: "google", providerId: String(googleClaims.providerId) }]
        : [],
      isProfileComplete: true,
      mobileVerified: true,
    });

    const accessToken = jwt.sign(
      { userId: newUser._id, phone: newUser.phone, role: newUser.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );
    const refreshToken = jwt.sign({ userId: newUser._id }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);

    const resolvedName = String((newUser as any).name || (newUser as any).fullName || "").trim();
    const resolvedPhoneRaw = String((newUser as any).phone || "");
    const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
    const resolvedPhone10 =
      resolvedPhoneDigits.length >= 10
        ? resolvedPhoneDigits.slice(-10)
        : resolvedPhoneDigits;
    const profileCompleted =
      resolvedName.length > 0 && /^[6-9]\d{9}$/.test(resolvedPhone10);

    return res.json({
      authState: "ACTIVE",
      profileCompleted,
      user: {
        ...toSafeUserResponse(newUser),
        profileCompleted,
        isProfileComplete: profileCompleted,
      },
      accessToken,
      refreshToken,
      token: accessToken,
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Account already exists" });
    }

    logAuthError("Onboarding completion failed", error);
    return res.status(500).json({ message: "Failed to complete onboarding" });
  }
};

export const login = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  // Password login disabled - use OTP or Google OAuth
  return res.status(401).json({
    error: "PASSWORD_LOGIN_DISABLED",
    message: "Password login has been removed. Please use OTP or Google OAuth to sign in.",
  });
};

// Original password login implementation (deprecated)
export const _loginDeprecated = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { identifier, email, phone, password } = req.body;
    const loginValue = identifier || email || phone;


    if (!loginValue) {
      res.status(400).json({ message: "Email or phone is required" });
      return;
    }

    const isEmail = String(loginValue).includes("@");

    const normalizedEmail = isEmail
      ? String(loginValue).toLowerCase().trim()
      : undefined;
    const cleanedPhone = !isEmail
      ? String(loginValue).replace(/\D/g, "")
      : undefined;

    // DEBUG: Log what we're searching for
    logger.info("[PASSWORD LOGIN] Login attempt");

    // Look up strictly by the normalized identifier
    let user;
    if (normalizedEmail) {
      user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
      if (!user && email) {
        const escapedEmail = String(email).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        user = await User.findOne({
          email: { $regex: new RegExp(`^${escapedEmail}$`, "i") },
        });
      }
    } else if (cleanedPhone) {
      user = await User.findOne({ phone: cleanedPhone }).select("+passwordHash");
    }

    logger.info("[PASSWORD LOGIN] Credential lookup completed", { matched: !!user });

    if (user && ((user as any).isDeleted || (user as any).deletedAt)) {
      res.status(403).json({ message: "Account is deleted" });
      return;
    }

    if (!user || !user.passwordHash) {
      res.status(400).json({ message: "Invalid email or password" });
      return;
    }

    // Check password with bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      res.status(400).json({ message: "Invalid email or password" });
      return;
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);

    const resolvedName = String((user as any).name || (user as any).fullName || "").trim();
    const resolvedPhoneRaw = String((user as any).phone || "");
    const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
    const resolvedPhone10 = resolvedPhoneDigits.length >= 10 ? resolvedPhoneDigits.slice(-10) : resolvedPhoneDigits;

    const hasName = resolvedName.length > 0;
    const hasPhone = /^[6-9]\d{9}$/.test(resolvedPhone10);
    const isPhoneVerified = !!(user as any).mobileVerified || !!(user as any).isProfileComplete;
    const profileCompleted = hasName && hasPhone;

    logger.info("[LOGIN] Authentication succeeded");

    const safeUser = toSafeUserResponse(user);
    res.json({
      message: "Login successful",
      user: {
        ...safeUser,
        profileCompleted,
        isProfileComplete: profileCompleted,
      },
      accessToken,
      refreshToken,
      token: accessToken,
    });

    try {
      await publish(
        createAccountNewLoginEvent({
          source: "identity",
          actor: { type: user.role === "admin" ? "admin" : "user", id: String(user._id) },
          userId: String(user._id),
        })
      );
    } catch (e) {
      logAuthError("Failed to publish account login event", e);
    }
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
    return;
  }
};

export const oauth = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { provider, providerId, email, name, phone } = req.body;
    const providerStr = String(provider || "").trim();
    const providerIdStr = String(providerId || "").trim();
    const emailStr = String(email || "").trim().toLowerCase();
    const nameStr = String(name || "").trim();

    // Check if user exists with this OAuth provider
    let user = await User.findOne({
      "oauthProviders.provider": providerStr,
      "oauthProviders.providerId": providerIdStr,
    });

    if (!user) {
      // Check if user exists with this email
      user = await User.findOne({ email: emailStr });
      if (user) {
        const accessError = accountAccessError(user);
        if (accessError) {
          return res.status(accessError.status).json({ error: accessError.error, message: accessError.message });
        }
        // Link OAuth provider to existing user
        user.oauthProviders = user.oauthProviders || [];
        user.oauthProviders.push({ provider: providerStr as IOAuthProvider["provider"], providerId: providerIdStr });
        await user.save();
      } else {
        // IMPORTANT: Do NOT create a user record here for ANY provider.
        // All new users must complete onboarding with OTP verification.
        // Return onboarding token for the frontend to complete registration.
        const onboardingToken = jwt.sign(
          {
            authState: "GOOGLE_AUTH_ONLY",
            email: emailStr,
            name: nameStr,
            provider: providerStr,
            providerId: providerIdStr,
          },
          JWT_SECRET,
          { expiresIn: "30m" }
        );

        return res.status(200).json({
          authState: "GOOGLE_AUTH_ONLY",
          signupRequired: true,
          email: emailStr,
          name: nameStr,
          provider: providerStr,
          providerId: providerIdStr,
          token: onboardingToken,
        });
      }
    }

    const oauthAccessError = accountAccessError(user);
    if (oauthAccessError) {
      return res.status(oauthAccessError.status).json({ error: oauthAccessError.error, message: oauthAccessError.message });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);

    const resolvedName = String((user as any).name || (user as any).fullName || "").trim();
    const resolvedPhoneRaw = String((user as any).phone || "");
    const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
    const resolvedPhone10 =
      resolvedPhoneDigits.length >= 10
        ? resolvedPhoneDigits.slice(-10)
        : resolvedPhoneDigits;

    const hasName = resolvedName.length > 0;
    const hasPhone = /^[6-9]\d{9}$/.test(resolvedPhone10);
    const profileCompleted = hasName && hasPhone;

    res.json({
      message: "OAuth login successful",
      user: toSafeUserResponse(user),
      accessToken,
      refreshToken,
      token: accessToken,
    });
  } catch (error) {
    res.status(500).json({ error: "OAuth login failed" });
    return;
  }
};

export const refresh = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({ message: "Refresh token is required" });
      return;
    }

    // Revocation storage is part of the authentication decision. A Redis error
    // must not turn a revoked refresh token into a valid session.
    const redisClient = require('../../../config/redis').default;
    try {
      const isBlacklisted = await redisClient.get(`blacklist:refresh:${refreshToken}`);
      if (isBlacklisted) {
        res.status(401).json({ message: "Refresh token revoked - please login again" });
        return;
      }
    } catch {
      return res.status(503).json({ error: "AUTH_REVOCATION_UNAVAILABLE", message: "Unable to verify session. Please retry." });
    }

    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as any;
    const userId = decoded.userId || decoded.id;
    const user = await new IdentityRepository().findById(userId);

    const accessError = accountAccessError(user);
    if (!user || accessError) {
      res.status(401).json({ message: "Invalid refresh token" });
      return;
    }

    // Refresh tokens rotate once. NX is atomic in Redis, so concurrent requests
    // using the same old token cannot each mint a fresh session.
    const oldTokenTtl = tokenTtlSeconds(refreshToken, 7 * 24 * 60 * 60);
    try {
      const rotation = await redisClient.set(
        `blacklist:refresh:${refreshToken}`,
        'rotated',
        { EX: oldTokenTtl, NX: true },
      );
      if (rotation !== "OK" && rotation !== true) {
        return res.status(401).json({ message: "Refresh token already used - please login again" });
      }
    } catch {
      return res.status(503).json({ error: "AUTH_REVOCATION_UNAVAILABLE", message: "Unable to rotate session. Please retry." });
    }

    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    // Generate new refresh token
    const newRefreshToken = jwt.sign(
      { userId: user._id },
      JWT_REFRESH_SECRET,
      { expiresIn: REFRESH_TOKEN_EXPIRY } as jwt.SignOptions
    );

    res.json({ 
      message: "Token refreshed",
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    res.status(401).json({ message: "Invalid refresh token" });
    return;
  }
};

export const logout = async (
  req: any,
  res: Response
): Promise<Response | void> => {
  try {
    // The access token has already been verified by authenticateToken.
    const userId = req.user?._id || req.userId;
    
    // Extract tokens from request body and headers
    const { refreshToken } = req.body;
    const authHeader = req.headers.authorization;
    const accessToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;

    // Import Redis client for token blacklisting
    const redisClient = require('../../../config/redis').default;
    
    if (!userId || !accessToken) {
      return res.status(401).json({ success: false, message: "Authenticated session is required" });
    }

    const revocations: Array<{ key: string; ttl: number }> = [{
      key: `blacklist:access:${accessToken}`,
      ttl: tokenTtlSeconds(accessToken, 24 * 60 * 60),
    }];

    if (refreshToken) {
      try {
        const decodedRefresh = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as any;
        const refreshUserId = decodedRefresh.userId || decodedRefresh.id;
        if (!refreshUserId || String(refreshUserId) !== String(userId)) {
          return res.status(400).json({ success: false, message: "Refresh token does not belong to this session" });
        }
        revocations.push({
          key: `blacklist:refresh:${refreshToken}`,
          ttl: tokenTtlSeconds(refreshToken, 7 * 24 * 60 * 60),
        });
      } catch {
        return res.status(400).json({ success: false, message: "Invalid refresh token" });
      }
    }

    try {
      if (typeof redisClient.multi === "function") {
        const transaction = redisClient.multi();
        for (const entry of revocations) {
          transaction.set(entry.key, "revoked", { EX: entry.ttl });
        }
        const result = await transaction.exec();
        if (!Array.isArray(result) || result.length !== revocations.length || result.some((value: unknown) => value == null)) {
          throw new Error("Token revocation transaction did not confirm all writes");
        }
      } else {
        // Lightweight test doubles may not implement MULTI; production Redis
        // clients use the atomic transaction branch above.
        for (const entry of revocations) {
          const result = await redisClient.set(entry.key, "revoked", { EX: entry.ttl });
          if (result !== "OK" && result !== true) throw new Error("Token revocation write failed");
        }
      }
    } catch (error) {
      logAuthError("Logout token revocation failed", error);
      return res.status(503).json({ success: false, error: "AUTH_REVOCATION_UNAVAILABLE", message: "Unable to revoke session. Please retry." });
    }

    return res.json({
      success: true,
      message: "Logout successful",
      tokensRevoked: revocations.length,
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Logout failed - unable to revoke session" 
    });
  }
};

// OAuth callback handlers
export const googleCallback = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const user = req.user as any;

    logger.info("Google OAuth callback received", { onboardingRequired: !!user?._signupRequired });

    if (!user) {
      // Redirect to frontend with error
      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
      res.redirect(`${frontendUrl}/auth/callback?error=authentication_failed`);
      return;
    }

    // Check if this is a signup required case (user not found in OAuth strategy)
    // IMPORTANT: do NOT create a partial user record. Issue a GOOGLE_AUTH_ONLY onboarding session.
    if (user._signupRequired) {
      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
      const redirectUrl = new URL(`${frontendUrl}/auth/callback`);

      const email = String(user.email || "").toLowerCase();
      const name = String(user.name || "");
      const avatar = String(user.avatar || "");
      const providerId = String(user.oauthProviders?.[0]?.providerId || "");

      const onboardingToken = jwt.sign(
        {
          authState: "GOOGLE_AUTH_ONLY",
          email,
          name,
          avatar,
          provider: "google",
          providerId,
        },
        JWT_SECRET,
        { expiresIn: "30m" }
      );

      redirectUrl.searchParams.set("token", onboardingToken);
      redirectUrl.searchParams.set("authState", "GOOGLE_AUTH_ONLY");
      redirectUrl.searchParams.set("email", email);
      redirectUrl.searchParams.set("name", name);
      redirectUrl.searchParams.set("avatar", avatar);

      res.redirect(redirectUrl.toString());
      return;
    }

    const accessError = accountAccessError(user);
    if (accessError) {
      res.redirect(`${process.env.FRONTEND_URL || "http://localhost:3000"}/auth/callback?error=${encodeURIComponent(accessError.error)}`);
      return;
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);

    // Redirect to frontend with tokens and user data
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const redirectUrl = new URL(`${frontendUrl}/auth/callback`);

    redirectUrl.searchParams.set("token", accessToken);
    redirectUrl.searchParams.set("refreshToken", refreshToken);
    redirectUrl.searchParams.set("userId", user._id.toString());
    redirectUrl.searchParams.set("name", user.name || "");
    redirectUrl.searchParams.set("email", user.email || "");
    redirectUrl.searchParams.set("phone", user.phone || "");
    redirectUrl.searchParams.set("avatar", user.avatar || "");
    redirectUrl.searchParams.set("role", user.role || "customer");
    redirectUrl.searchParams.set("isAdmin", (user.role === "admin").toString());
    redirectUrl.searchParams.set("isProfileComplete", (user.isProfileComplete || false).toString());

    res.redirect(redirectUrl.toString());
  } catch (error) {
    logAuthError("Google OAuth callback failed", error);
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(`${frontendUrl}/auth/callback?error=callback_failed`);
    return;
  }
};

/**
 * Google Mobile Auth - Token-based authentication for React Native
 * Accepts Google ID token from mobile client, verifies it, and returns app tokens
 */
export const googleMobileAuth = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ error: "ID token is required" });
    }

    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    if (!GOOGLE_CLIENT_ID) {
      logger.error("GOOGLE_CLIENT_ID not configured");
      return res.status(503).json({ error: "Google OAuth not configured" });
    }

    // Verify Google ID token
    const client = new OAuth2Client(GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return res.status(401).json({ error: "Invalid ID token" });
    }

    const googleId = payload.sub;
    const email = payload.email;
    const name = payload.name || "";
    const avatar = payload.picture;

    if (!email) {
      return res.status(400).json({ error: "Google account has no email" });
    }

    logger.info("Google mobile identity token verified");

    if (payload.email_verified !== true) {
      return res.status(401).json({ error: "Google account email is not verified" });
    }

    const resolution = await resolveVerifiedGoogleAccount({
      providerId: googleId,
      email,
      emailVerified: payload.email_verified === true,
    });
    if (resolution.state === "deleted") {
      return res.status(403).json({ error: "Account is deleted" });
    }
    let user = resolution.state === "existing" ? resolution.user : null;

    if (user) {
      const accessError = accountAccessError(user);
      if (accessError) {
        return res.status(accessError.status).json({ error: accessError.error, message: accessError.message });
      }
    }

    if (!user) {
      // New user - need phone number for signup
      // Return onboarding required response
      const onboardingToken = jwt.sign(
        {
          authState: "GOOGLE_AUTH_ONLY",
          email,
          name,
          avatar,
          provider: "google",
          providerId: googleId,
        },
        JWT_SECRET,
        { expiresIn: "30m" }
      );

      return res.status(200).json({
        onboardingRequired: true,
        onboardingToken,
        user: {
          email,
          name,
          avatar,
        },
      });
    }

    const profilePatch: Record<string, unknown> = {};
    if (!String(user.name || "").trim() && name) profilePatch.name = name;
    if (avatar && !user.avatar) profilePatch.avatar = avatar;
    if (Object.keys(profilePatch).length) {
      user = await new IdentityRepository().update(user._id, profilePatch);
      if (!user) return res.status(404).json({ error: "User not found" });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    const refreshToken = jwt.sign(
      { userId: user._id },
      JWT_REFRESH_SECRET,
      { expiresIn: REFRESH_TOKEN_EXPIRY } as jwt.SignOptions
    );

    logger.info("Google mobile authentication succeeded");

    return res.json({
      message: "Login successful",
      accessToken,
      refreshToken,
      user: toSafeUserResponse(user),
    });
  } catch (error: any) {
    logAuthError("Google mobile authentication failed", error);
    return res.status(500).json({ error: "Google authentication failed" });
  }
};

export const changePassword = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  // Password change disabled - use OTP or Google OAuth
  return res.status(401).json({
    error: "PASSWORD_FEATURE_DISABLED",
    message: "Password login has been removed. You sign in with Google or OTP - no password needed.",
  });
};

// Original changePassword implementation (deprecated)
export const _changePasswordDeprecated = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must be at least 6 characters long",
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if ((user as any).isDeleted || (user as any).deletedAt) {
      return res.status(403).json({ message: "Account is deleted" });
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    user.passwordHash = newPasswordHash;
    await user.save();

    try {
      await publish(
        createAccountPasswordChangedEvent({
          source: "identity",
          actor: { type: user.role === "admin" ? "admin" : "user", id: String(user._id) },
          userId: String(user._id),
        })
      );
    } catch (e) {
      logAuthError("Failed to publish account password change event", e);
    }

    res.json({
      message: "Password changed successfully",
    });
  } catch (error) {
    logAuthError("Password change failed", error);
    res.status(500).json({ error: "Failed to change password" });
    return;
  }
};

// Send OTP for authentication (login/signup) - CUSTOMER PHONE-ONLY
export const sendAuthOTP = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone is required" });
    }

    // Validate phone number format
    const isPhone = validatePhoneNumber(phone);

    if (!isPhone) {
      return res.status(400).json({
        message: "Invalid phone format",
      });
    }

    const cleanedPhone = String(phone).replace(/\D/g, "");
    logger.info("[OTP LOGIN] Account lookup started");

    // ============================================================
    // USER LOOKUP (Phone only)
    // ============================================================
    let user: any = null;
    user = await User.findOne({ phone: cleanedPhone });

    logger.info("[OTP LOGIN] Account lookup completed", { matched: !!user });

    // ============================================================
    // NEW USER FLOW - Send OTP for onboarding
    // ============================================================
    if (!user) {
      logger.info("[OTP LOGIN] New user - will redirect to onboarding after OTP verification");
      // Continue to send OTP - verification will handle onboarding redirect
    } else {
      // User EXISTS - validate status

      // Soft-deleted user → 400
      if (user.isDeleted || user.deletedAt) {
        logger.info("[OTP LOGIN] Account is deactivated");
        return res.status(400).json({
          message: "This account has been deactivated. Please contact support.",
        });
      }

      // Suspended/inactive user → 400
      if (user.status === "suspended") {
        logger.info("[OTP LOGIN] Account is suspended");
        return res.status(400).json({
          message: "This account has been suspended. Please contact support.",
        });
      }

      if (user.status === "pending") {
        logger.info("[OTP LOGIN] Account is pending");
        return res.status(400).json({
          message: "This account is pending verification. Please complete registration first.",
        });
      }

      logger.info("[OTP LOGIN] ✓ User validated, proceeding with OTP");
    }

    // Use phone for OTP
    const targetPhone = user ? (user?.phone || phone) : phone;

    // Generate 6-digit OTP
    const otp = generateOTP();
    
    // Create OTP record (phone-based only)
    const otpPayload: any = {
      phone: String(targetPhone).replace(/\D/g, ""),
      otp,
      type: user ? "login" : "signup", // New users get signup type for onboarding
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      isUsed: false,
      attempts: 0,
    };

    const otpRecord = new Otp(otpPayload);
    await otpRecord.save();

    // MOCK MODE: Skip SMS sending in development
    if (process.env.NODE_ENV === "development" && process.env.MOCK_OTP === "true") {
      // Print mock codes to the backend console so they are visible via
      // `docker compose logs backend` during local development.
      if (process.env.NODE_ENV === "development") {
        logger.info("[MOCK OTP] Login/signup verification code generated", {
          phone: String(targetPhone).replace(/\D/g, ""),
          type: otpPayload.type,
          otp,
          expiresInSeconds: 600,
        });
      }
      const mockResponse: any = {
        message: "OTP sent successfully (mock mode)",
        expiresIn: 600,
        sentTo: "phone",
        isNewUser: !user, // Indicate if this is a new user
      };
      return res.json(mockResponse);
    }

    // Send OTP via SMS
    const message = `<#> Your VyaparSetu OTP is ${otp}\nFA+9qCX9VSu`;
    await sendSMS(targetPhone, message);

    res.json({
      message: "OTP sent successfully",
      expiresIn: 600, // 10 minutes in seconds
      sentTo: "phone",
      isNewUser: !user, // Indicate if this is a new user for frontend routing
    });
  } catch (error: any) {
    logAuthError("OTP delivery failed", error);
    res.status(500).json({ 
      message: "Failed to send OTP",
      details: process.env.NODE_ENV === "development" ? error.message : undefined
    });
    return;
  }
};

// Verify OTP for authentication - CUSTOMER PHONE-ONLY
export const verifyAuthOTP = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { phone, otp } = req.body;

    // CRITICAL: OTP is ALWAYS required - no bypass
    if (!otp || String(otp).trim().length === 0) {
      logger.warn("[OTP VERIFY] Attempt to verify without OTP");
      return res.status(400).json({ error: "OTP is required" });
    }

    // Validate OTP format (must be 6 digits)
    if (!/^\d{6}$/.test(String(otp))) {
      logger.warn("[OTP VERIFY] Invalid OTP format");
      return res.status(400).json({ error: "OTP must be 6 digits" });
    }

    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }

    const normalizedPhone = String(phone).replace(/\D/g, "");

    // Check if user exists
    let user: any | null = null;
    user = await User.findOne({ phone: normalizedPhone });

    if (user) {
      const accessError = accountAccessError(user);
      if (accessError) {
        return res.status(accessError.status).json({ error: accessError.error, message: accessError.message });
      }
    }

    // Determine OTP type based on user existence
    const otpType = user ? "login" : "signup";

    // Find OTP record by phone
    const otpRecord = await Otp.findOne({
      phone: normalizedPhone,
      type: otpType,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      logger.warn("[OTP VERIFY] No valid OTP found", { type: otpType });
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    // Check attempts BEFORE verification
    if (otpRecord.attempts >= 3) {
      logger.warn("[OTP VERIFY] Max attempts exceeded");
      return res.status(400).json({
        error: "Maximum OTP attempts exceeded. Please request a new OTP.",
      });
    }

    // CRITICAL: Verify OTP matches exactly
    const otpMatches = String(otpRecord.otp).trim() === String(otp).trim();
    
    if (!otpMatches) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      
      logger.warn("[OTP VERIFY] Invalid OTP attempt", { attempts: otpRecord.attempts });
      
      return res.status(400).json({
        error: `Invalid OTP. ${3 - otpRecord.attempts} attempts remaining.`,
      });
    }

    // OTP is valid - mark as used
    logger.info("[OTP VERIFY] OTP verified successfully");
    otpRecord.isUsed = true;
    await otpRecord.save();

    // ============================================================
    // NEW USER FLOW - Redirect to onboarding
    // ============================================================
    if (!user) {
      logger.info("[OTP VERIFY] New user - redirecting to onboarding");
      
      return res.json({
        message: "OTP verified successfully",
        requiresOnboarding: true,
        phone: normalizedPhone,
      });
    }

    // ============================================================
    // EXISTING USER FLOW - Login
    // ============================================================
    logger.info("[OTP VERIFY] Existing account authentication succeeded");

    // Successful OTP login means the phone is verified for this account
    // Use updateOne to avoid triggering validation on other fields (e.g., old addresses missing required fields)
    if (!(user as any).mobileVerified) {
      await User.updateOne(
        { _id: user._id },
        { $set: { mobileVerified: true } }
      );
      (user as any).mobileVerified = true;
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY } as jwt.SignOptions
    );

    const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);

    const resolvedName = String((user as any).name || (user as any).fullName || "").trim();
    const resolvedPhoneRaw = String((user as any).phone || "");
    const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
    const resolvedPhone10 = resolvedPhoneDigits.length >= 10 ? resolvedPhoneDigits.slice(-10) : resolvedPhoneDigits;

    const hasName = resolvedName.length > 0;
    const hasPhone = /^[6-9]\d{9}$/.test(resolvedPhone10);
    const isPhoneVerified =
      !!(user as any).mobileVerified || !!(user as any).isProfileComplete;
    const profileCompleted = hasName && hasPhone;

    // DEBUG: Log profile completion status
    logger.info("[OTP VERIFY] Profile completion evaluated", { profileCompleted });

    const safeUser = toSafeUserResponse(user);
    res.json({
      message: "Login successful",
      user: {
        ...safeUser,
        profileCompleted,
        isProfileComplete: profileCompleted,
      },
      accessToken,
      refreshToken,
      token: accessToken,
    });
  } catch (error) {
    logAuthError("OTP verification failed", error);
    res.status(500).json({ error: "Failed to verify OTP" });
    return;
  }
};

// Check if phone number exists
export const checkPhoneExists = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: "Phone number is required" });
    }

    // Validate phone number format
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ error: "Invalid phone number format" });
    }

    // Check if phone exists in User collection
    const existingUser = await User.findOne({ phone });

    return res.status(200).json({
      exists: !!existingUser,
      message: existingUser 
        ? "This phone number is already registered" 
        : "Phone number is available",
    });
  } catch (error) {
    logAuthError("Phone existence check failed", error);
    return res.status(500).json({ error: "Failed to check phone number" });
  }
};

// Complete user profile for OAuth users
export const completeProfile = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    // Log request for debugging
    logger.info("Profile completion requested");

    const userId = (req as any).userId || (req as any).user?._id || (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "Invalid user session" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Explicit allowlist with validation - prevents mass assignment and empty string overwrites

    // Name: only update if explicitly provided and non-empty
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== "string" || req.body.name.trim().length === 0) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
      user.name = req.body.name.trim();
    } else if (req.body.fullName !== undefined) {
      // Support legacy fullName field
      if (typeof req.body.fullName !== "string" || req.body.fullName.trim().length === 0) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
      user.name = req.body.fullName.trim();
    }

    // Email: optional/deprecated - validate format if provided but don't require
    if (req.body.email !== undefined) {
      const emailValue = String(req.body.email).trim().toLowerCase();
      // Allow empty string (deprecated field)
      if (emailValue !== "") {
        // Validate format only if non-empty
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailValue)) {
          return res.status(400).json({ message: "Invalid email format" });
        }

        // Check for uniqueness if email is changing
        if (emailValue !== user.email) {
          const existingEmail = await User.findOne({ email: emailValue, _id: { $ne: userId } });
          if (existingEmail) {
            return res.status(400).json({ message: "Email already in use by another account" });
          }
          user.email = emailValue;
        }
      }
    }

    // Phone: validate and uniqueness before update
    if (req.body.phone !== undefined) {
      const phoneValue = String(req.body.phone).trim();
      // Check for empty string
      if (phoneValue === "") {
        // Only allow empty phone if it's not already set or if it's not required
        // But the schema allows undefined, so we'll treat empty as an empty string
        // which is excluded from the unique index
        user.phone = "";
      } else {
        const digits = phoneValue.replace(/\D/g, "");
        const phone10 = digits.length >= 10 ? digits.slice(-10) : digits;
        if (!/^[6-9]\d{9}$/.test(phone10)) {
          return res.status(400).json({ message: "Invalid phone number format" });
        }

        // Check for uniqueness if phone is changing
        if (phone10 !== user.phone) {
          const existingPhone = await User.findOne({ phone: phone10, _id: { $ne: userId } });
          if (existingPhone) {
            return res.status(400).json({ message: "Phone number already in use by another account" });
          }
          user.phone = phone10;
        }
      }
    }

    // Avatar: only update if provided
    if (req.body.avatar !== undefined) {
      user.avatar = req.body.avatar;
    }

    // PreferredLanguage: only update if provided
    if (req.body.preferredLanguage !== undefined) {
      user.preferredLanguage = req.body.preferredLanguage;
    }

    // AppLanguage: only update if provided
    if (req.body.appLanguage !== undefined) {
      user.appLanguage = req.body.appLanguage;
    }

    // Recalculate profile completion safely - PHONE-ONLY for customers
    const resolvedName = String(user.name || "").trim();
    const resolvedPhoneRaw = String(user.phone || "");
    const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
    const resolvedPhone10 = resolvedPhoneDigits.length >= 10 ? resolvedPhoneDigits.slice(-10) : resolvedPhoneDigits;

    // Customer profile completion: name + phone only (email deprecated)
    const hasName = resolvedName.length > 0;
    const hasPhone = /^[6-9]\d{9}$/.test(resolvedPhone10);
    
    const profileCompleted = hasName && hasPhone;

    // Persist completion status
    user.isProfileComplete = profileCompleted;
    if (hasPhone) user.mobileVerified = true;
    await user.save();

    // Construct safe user object
    const sanitizedUser = toSafeUserResponse(user);
    if (!sanitizedUser) {
      throw new Error("Failed to sanitize user object");
    }

    const safeUser = {
      ...sanitizedUser,
      isProfileComplete: profileCompleted,
      profileCompleted,
      authState: "ACTIVE",
    };

    return res.status(200).json({ success: true, user: safeUser });
  } catch (err: any) {
    logAuthError("Profile completion failed", err);
    
    // Handle validation errors specifically
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e: any) => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }

    // Handle MongoDB duplicate key errors (code 11000)
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0] || 'field';
      return res.status(400).json({ 
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} already in use by another account` 
      });
    }

    // Return more details in non-production environments to help debug
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(500).json({ 
      message: isDev ? `Server error: ${err.message}` : "Server error" 
    });
  }
};

// Get current user profile
export const getMe = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    
    
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const user = await new IdentityRepository().findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }


    // Authoritative profile completion check (server-side)
    const resolvedName = String((user as any).name || (user as any).fullName || "").trim();
    const resolvedPhoneRaw = String((user as any).phone || "");
    const resolvedPhoneDigits = resolvedPhoneRaw.replace(/\D/g, "");
    const resolvedPhone10 = resolvedPhoneDigits.length >= 10 ? resolvedPhoneDigits.slice(-10) : resolvedPhoneDigits;

    const hasName = resolvedName.length > 0;
    const hasPhone = /^[6-9]\d{9}$/.test(resolvedPhone10);
    const isPhoneVerified = !!user.mobileVerified || !!(user as any).isProfileComplete; // Backward compatible
    const profileCompleted = hasName && hasPhone;

    // Construct safe user object with only allowed fields
    const safeUser = {
      ...toSafeUserResponse(user),
      isProfileComplete: profileCompleted,
      profileCompleted,
      authState: "ACTIVE",
    };


    res.status(200).json({ user: safeUser });
  } catch (error: any) {
    logAuthError("Profile retrieval failed", error);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

// Delete user account
export const deleteAccount = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    await deleteAccountAcrossStores(String(userId), {
      accessToken: req.headers.authorization?.replace(/^Bearer\s+/i, ""),
      refreshToken: req.body?.refreshToken,
    });
    return res.json({ message: "Account deactivated successfully" });
  } catch (error: any) {
    logAuthError("Account deletion failed", error);
    const status = error?.code === "ACCOUNT_NOT_FOUND" ? 404 : error?.partial ? 503 : 500;
    res.status(status).json({ error: error?.code || "ACCOUNT_DELETION_FAILED", message: error?.message || "Failed to delete account" });
  }
};
