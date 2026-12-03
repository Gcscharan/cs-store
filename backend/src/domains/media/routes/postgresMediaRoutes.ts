import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import { authenticateToken } from "../../../middleware/auth";
import { uploadPostgresMedia, getPostgresMedia, deletePostgresMedia } from "../controllers/PostgresMediaController";
import { MediaPurpose } from "../repositories/PostgresMediaRepository";
import { maxBytesForPurpose, MAX_ACTIVE_MEDIA_DOWNLOADS, MAX_ACTIVE_MEDIA_UPLOADS } from "../services/PostgresMediaStorageService";

const router = Router();
let activeUploads = 0;
let activeDownloads = 0;

function purposeFromHeader(req: Request): MediaPurpose | null {
  const purpose = req.header("X-Media-Purpose");
  return purpose && ["product_image", "product_video", "profile_image", "review_image", "delivery_kyc"].includes(purpose)
    ? purpose as MediaPurpose
    : null;
}

function reserveUploadSlot(_req: Request, res: Response, next: NextFunction): void {
  if (activeUploads >= MAX_ACTIVE_MEDIA_UPLOADS) {
    res.status(503).json({ code: "MEDIA_UPLOAD_BUSY", message: "Upload capacity is temporarily full; retry shortly" });
    return;
  }
  activeUploads += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeUploads = Math.max(0, activeUploads - 1);
  };
  res.once("finish", release);
  res.once("close", release);
  next();
}

function reserveDownloadSlot(_req: Request, res: Response, next: NextFunction): void {
  if (activeDownloads >= MAX_ACTIVE_MEDIA_DOWNLOADS) {
    res.status(503).json({ code: "MEDIA_DOWNLOAD_BUSY", message: "Download capacity is temporarily full; retry shortly" });
    return;
  }
  activeDownloads += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeDownloads = Math.max(0, activeDownloads - 1);
  };
  res.once("finish", release);
  res.once("close", release);
  next();
}

export function isRoleAllowedForPurpose(purpose: MediaPurpose, role: unknown): boolean {
  if ((purpose === "product_image" || purpose === "product_video") && role !== "admin") return false;
  if (purpose === "delivery_kyc" && role !== "delivery" && role !== "admin") return false;
  return true;
}

function authorizePurpose(req: Request, res: Response, next: NextFunction): void {
  const purpose = purposeFromHeader(req);
  const role = (req as any).user?.role;
  if (!purpose) {
    res.status(400).json({ code: "INVALID_MEDIA_PURPOSE", message: "X-Media-Purpose is required" });
    return;
  }
  if (!isRoleAllowedForPurpose(purpose, role)) {
    res.status(403).json({ code: "MEDIA_ACCESS_DENIED", message: purpose === "delivery_kyc" ? "Delivery role required" : "Admin role required" });
    return;
  }
  next();
}

function parseMultipart(req: Request, res: Response, next: NextFunction): void {
  const purpose = purposeFromHeader(req);
  const maxBytes = purpose ? maxBytesForPurpose(purpose) : 1;
  const parser = multer({
    storage: multer.memoryStorage(),
    limits: { files: 1, fields: 0, fileSize: maxBytes, fieldNameSize: 64, fieldSize: 0 },
    fileFilter: (_request, file, callback) => {
      const mimeType = file.mimetype.toLowerCase();
      const allowed = purpose === "product_video"
        ? ["video/mp4", "video/quicktime", "video/x-msvideo", "video/x-matroska", "video/webm"].includes(mimeType)
        : purpose !== null && ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(mimeType);
      if (!allowed) return callback(new Error("Unsupported MIME type"));
      callback(null, true);
    },
  });
  parser.single("file")(req, res, (error?: any) => {
    if (!error) return next();
    const status = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    res.status(status).json({ code: status === 413 ? "MEDIA_TOO_LARGE" : "INVALID_MEDIA_UPLOAD", message: "Upload was rejected" });
  });
}

router.post("/upload", authenticateToken, reserveUploadSlot, authorizePurpose, parseMultipart, uploadPostgresMedia);

router.get("/health", async (_req, res) => {
  try {
    const { checkPostgresConnection } = await import("../../../postgres/pool");
    await checkPostgresConnection();
    res.json({ postgres: "ready" });
  } catch {
    res.status(503).json({ postgres: "unavailable" });
  }
});

// Public media can be fetched without a token. If a token is supplied, it is validated;
// private documents always require a valid token and are authorized by the controller.
function optionalAuthentication(req: Request, res: Response, next: NextFunction): void {
  if (!req.header("authorization")) return next();
  void authenticateToken(req as any, res, next);
}

router.get("/:id", reserveDownloadSlot, optionalAuthentication, getPostgresMedia);
router.delete("/:id", authenticateToken, deletePostgresMedia);

export default router;
