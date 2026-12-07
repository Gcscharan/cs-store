import { logger } from '../utils/logger';
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { IdentityRepository } from "../postgres/identityRepository";


interface AuthRequest extends Request {
  user?: any;
  file?: any; // For multer file uploads
}

interface GoogleAuthOnlyClaims {
  authState: "GOOGLE_AUTH_ONLY";
  email: string;
  provider?: string;
  providerId?: string;
  name?: string;
}

// Export the interface for use in other files
export { AuthRequest };

export const authenticateGoogleAuthOnly = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return res.status(500).json({ message: "Server misconfigured" });
    }

    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = jwt.verify(token, jwtSecret) as any;

    // GOOGLE_AUTH_ONLY onboarding sessions must NOT be treated as ACTIVE auth.
    // They do not correspond to a persisted user yet.
    if (decoded?.authState === "GOOGLE_AUTH_ONLY" && decoded?.email) {
      (req as any).googleAuthOnly = decoded as GoogleAuthOnlyClaims;
      return next();
    }

    if (decoded?.authState !== "GOOGLE_AUTH_ONLY" || !decoded?.email) {
      return res.status(403).json({ message: "Invalid onboarding session" });
    }

    (req as any).googleAuthOnly = decoded as GoogleAuthOnlyClaims;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return res.status(500).json({ message: "Server misconfigured" });
    }

    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // A blacklist lookup failure must fail closed. Otherwise a revoked token
    // would become valid whenever Redis is unavailable.
    try {
      const redisClient = require('../config/redis').default;
      const isBlacklisted = await redisClient.get(`blacklist:access:${token}`);
      if (isBlacklisted) {
        return res.status(401).json({ message: "Token revoked - please login again", code: "TOKEN_REVOKED" });
      }
    } catch (redisError) {
      const error = redisError as { name?: unknown; code?: unknown };
      logger.warn('[Auth] Revocation check unavailable', {
        errorName: typeof error?.name === 'string' ? error.name : 'Error',
        errorCode: typeof error?.code === 'string' ? error.code : undefined,
      });
      return res.status(503).json({
        message: "Authentication service temporarily unavailable",
        code: "AUTH_VERIFICATION_UNAVAILABLE",
      });
    }

    const decoded = jwt.verify(token, jwtSecret) as any;

    if (typeof decoded.userId !== "string" || !/^[a-fA-F0-9]{24}$/.test(decoded.userId)) {
      return res.status(401).json({ message: "Invalid userId in token", code: "INVALID_USERID" });
    }
    
    const user = await new IdentityRepository().findById(decoded.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isDeleted || user.deletedAt) {
      return res.status(403).json({ message: "Account is deleted" });
    }

    // Check if user account is active
    if (user.status === 'suspended') {
      return res.status(403).json({ message: "Account suspended" });
    }

    // Set both user object and userId for compatibility
    req.user = { ...user, id: user._id };
    (req as any).userId = user._id.toString();
    
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      if (error.name === "TokenExpiredError") {
        return res.status(401).json({ message: "Token expired", code: "TOKEN_EXPIRED" });
      }

      if (error.name === "JsonWebTokenError") {
        return res.status(401).json({ message: "Invalid token", code: "INVALID_TOKEN" });
      }
    }

    const authError = error as { name?: unknown; code?: unknown };
    logger.warn('[Auth] Identity verification unavailable', {
      errorName: typeof authError?.name === 'string' ? authError.name : 'Error',
      errorCode: typeof authError?.code === 'string' ? authError.code : undefined,
    });
    return res.status(503).json({
      message: "Authentication service temporarily unavailable",
      code: "AUTH_VERIFICATION_UNAVAILABLE",
    });
  }
};

export const requireRole = (roles: string[]) => {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Response | void => {
    const debug = process.env.NODE_ENV !== "production";
    
    // Normalize target roles
    const normalizedTargetRoles = (roles || [])
      .map((r) => String(r || "").trim().toLowerCase())
      .filter(Boolean);

    if (debug) logger.info('[Auth] requireRole - checking roles:', normalizedTargetRoles);
    
    if (!req.user) {
      if (debug) logger.info('[Auth] requireRole - no req.user, returning 401');
      return res.status(401).json({ message: "Authentication required" });
    }

    const userRole = String(req.user.role || "").trim().toLowerCase();
    const isAllowed = normalizedTargetRoles.includes(userRole);

    if (debug) {
      logger.info('[Auth] requireRole - user role:', userRole);
      logger.info('[Auth] requireRole - role check:', isAllowed);
    }

    if (!isAllowed) {
      if (debug) logger.info('[Auth] requireRole - role not allowed, returning 403');

      const roleLabel = (r: string): string =>
        r.length > 0 ? r.charAt(0).toUpperCase() + r.slice(1) : r;

      const message =
        normalizedTargetRoles.length === 1
          ? `${roleLabel(normalizedTargetRoles[0])} role required`
          : `One of the following roles required: ${normalizedTargetRoles.map(roleLabel).join(", ")}`;

      return res.status(403).json({ message });
    }

    if (debug) logger.info('[Auth] requireRole - role check passed, calling next()');
    next();
  };
};

// Specific middleware for delivery role
export const requireDeliveryRole = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Response | void => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const userRole = String(req.user.role || "").trim().toLowerCase();
  if (userRole !== "delivery") {
    return res
      .status(403)
      .json({ message: "Access denied. Delivery role required." });
  }

  next();
};
