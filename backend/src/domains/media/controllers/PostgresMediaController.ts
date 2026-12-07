import { Request, Response } from "express";
import { getPostgresPool } from "../../../postgres/pool";
import { MediaPurpose, PostgresMediaRepository } from "../repositories/PostgresMediaRepository";
import { MediaStorageService, MediaValidationError } from "../services/PostgresMediaStorageService";
import { assertPostgresProductMediaUnreferenced, ProductMediaInUseError } from "../services/productMediaOwnership";

const purposes: MediaPurpose[] = ["product_image", "product_video", "profile_image", "review_image", "delivery_kyc"];

function createService(): MediaStorageService {
  return new MediaStorageService(new PostgresMediaRepository(getPostgresPool()));
}

function asOwnerType(role: unknown): "customer" | "admin" | "delivery" {
  if (role === "admin") return "admin";
  if (role === "delivery") return "delivery";
  return "customer";
}

export function canReadPrivateMedia(media: { ownerId: string }, user: any): boolean {
  return Boolean(user && (user.role === "admin" || String(user._id) === media.ownerId));
}

export async function uploadPostgresMedia(req: Request, res: Response): Promise<void> {
  try {
    const purpose = String(req.header("X-Media-Purpose") || "") as MediaPurpose;
    const file = (req as any).file as Express.Multer.File | undefined;
    const user = (req as any).user;
    if (!purposes.includes(purpose)) {
      res.status(400).json({ code: "INVALID_MEDIA_PURPOSE", message: "X-Media-Purpose is required and must be supported" });
      return;
    }
    if (!file || !user?._id) {
      res.status(400).json({ code: "MEDIA_FILE_REQUIRED", message: "A file and authenticated owner are required" });
      return;
    }

    const stored = await createService().store({
      bytes: file.buffer,
      originalFilename: file.originalname || "upload",
      claimedMimeType: file.mimetype,
      purpose,
      ownerType: asOwnerType(user.role),
      ownerId: String(user._id),
      idempotencyKey: req.header("Idempotency-Key") || undefined,
    });
    if (stored.idempotencyConflict) {
      res.status(409).json({ code: "IDEMPOTENCY_KEY_REUSED", message: "This idempotency key was already used and cannot be reused" });
      return;
    }

    res.status(stored.duplicate ? 200 : 201).json({
      id: stored.media.id,
      mediaId: stored.media.id,
      url: `/api/media/${stored.media.id}`,
      contentType: stored.media.mimeType,
      size: stored.media.fileSize,
      checksumSha256: stored.media.checksumSha256,
      visibility: stored.media.visibility,
      duplicate: stored.duplicate,
    });
  } catch (error: any) {
    if (error instanceof MediaValidationError) {
      res.status(error.statusCode).json({ code: "INVALID_MEDIA", message: error.message });
      return;
    }
    if (error?.code === "23505") {
      res.status(409).json({ code: "MEDIA_CONFLICT", message: "Media upload conflicts with an existing record" });
      return;
    }
    res.status(503).json({ code: "MEDIA_STORAGE_UNAVAILABLE", message: "Media storage is temporarily unavailable" });
  }
}

export async function getPostgresMedia(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    res.status(404).json({ code: "MEDIA_NOT_FOUND", message: "Media not found" });
    return;
  }
  try {
    const media = await createService().findById(id);
    if (!media) {
      res.status(404).json({ code: "MEDIA_NOT_FOUND", message: "Media not found" });
      return;
    }
    if (media.visibility === "private" && !canReadPrivateMedia(media, (req as any).user)) {
      res.status((req as any).user ? 403 : 401).json({ code: "MEDIA_ACCESS_DENIED", message: "Media access denied" });
      return;
    }

    res.setHeader("Content-Type", media.mimeType);
    res.setHeader("Content-Length", String(media.fileSize));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", `inline; filename="${media.sanitizedFilename.replace(/["\\\r\n]/g, "_")}"`);
    res.setHeader("Cache-Control", media.visibility === "private" ? "private, no-store" : "public, max-age=3600, immutable");
    res.end(media.content);
  } catch {
    res.status(503).json({ code: "MEDIA_STORAGE_UNAVAILABLE", message: "Media storage is temporarily unavailable" });
  }
}

export async function deletePostgresMedia(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    res.status(404).json({ code: "MEDIA_NOT_FOUND", message: "Media not found" });
    return;
  }
  try {
    const service = createService();
    const media = await service.findMetadataById(id);
    if (!media) {
      res.status(404).json({ code: "MEDIA_NOT_FOUND", message: "Media not found" });
      return;
    }
    const user = (req as any).user;
    const adminOnly = media.purpose === "product_image" || media.purpose === "product_video";
    if (adminOnly && user?.role !== "admin") {
      res.status(403).json({ code: "MEDIA_ACCESS_DENIED", message: "Admin role required" });
      return;
    }
    if (user?.role !== "admin" && String(user?._id) !== media.ownerId) {
      res.status(403).json({ code: "MEDIA_ACCESS_DENIED", message: "Media access denied" });
      return;
    }
    if (media.purpose === "product_image" || media.purpose === "product_video") {
      await assertPostgresProductMediaUnreferenced(id);
    }
    await service.softDelete(id);
    res.status(204).end();
  } catch (error) {
    if (error instanceof ProductMediaInUseError) {
      res.status(409).json({ code: "MEDIA_IN_USE", message: "Remove this media from its product before deleting it" });
      return;
    }
    res.status(503).json({ code: "MEDIA_STORAGE_UNAVAILABLE", message: "Media storage is temporarily unavailable" });
  }
}
