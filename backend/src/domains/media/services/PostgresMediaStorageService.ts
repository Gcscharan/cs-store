import crypto from "crypto";
import { randomUUID } from "crypto";
import {
  MediaInsertResult,
  MediaMetadata,
  MediaPurpose,
  MediaRepository,
  MediaVisibility,
  StoredMedia,
} from "../repositories/PostgresMediaRepository";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_KYC_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_ACTIVE_MEDIA_UPLOADS = 2;
export const MAX_ACTIVE_MEDIA_DOWNLOADS = 2;

export interface StoreMediaInput {
  bytes: Buffer;
  originalFilename: string;
  claimedMimeType: string;
  purpose: MediaPurpose;
  ownerType: "customer" | "admin" | "delivery";
  ownerId: string;
  idempotencyKey?: string;
}

export class MediaValidationError extends Error {
  constructor(message: string, public readonly statusCode: number = 400) {
    super(message);
    this.name = "MediaValidationError";
  }
}

export class MediaStorageService {
  constructor(private readonly repository: MediaRepository) {}

  async store(input: StoreMediaInput): Promise<MediaInsertResult> {
    const detectedMimeType = detectSupportedMime(input.bytes);
    if (!detectedMimeType || detectedMimeType !== input.claimedMimeType) {
      throw new MediaValidationError("File content does not match an allowed MIME type");
    }
    const purposeLimit = maxBytesForPurpose(input.purpose);
    if (input.bytes.length === 0 || input.bytes.length > purposeLimit) {
      throw new MediaValidationError(`File size must be between 1 and ${purposeLimit} bytes`, 413);
    }
    if (!isMimeAllowedForPurpose(input.purpose, detectedMimeType)) {
      throw new MediaValidationError("MIME type is not allowed for this media purpose");
    }
    if (!input.ownerId || input.ownerId.length > 128) {
      throw new MediaValidationError("Invalid media owner");
    }
    if (input.idempotencyKey && (input.idempotencyKey.length > 128 || !/^[\w.:-]+$/.test(input.idempotencyKey))) {
      throw new MediaValidationError("Invalid Idempotency-Key header");
    }

    const checksumSha256 = crypto.createHash("sha256").update(input.bytes).digest("hex");
    const id = randomUUID();
    const filename = sanitizeFilename(input.originalFilename);
    const visibility: MediaVisibility = input.purpose === "delivery_kyc" ? "private" : "public";
    return this.repository.insertOrGet({
      id,
      storageKey: id,
      purpose: input.purpose,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      originalFilename: input.originalFilename.slice(0, 255),
      sanitizedFilename: filename,
      mimeType: detectedMimeType,
      fileSize: input.bytes.length,
      checksumSha256,
      idempotencyKey: input.idempotencyKey,
      visibility,
      content: input.bytes,
    });
  }

  findById(id: string): Promise<StoredMedia | null> {
    return this.repository.findById(id);
  }

  findMetadataById(id: string): Promise<MediaMetadata | null> {
    return this.repository.findMetadataById(id);
  }

  softDelete(id: string): Promise<MediaMetadata | null> {
    return this.repository.softDelete(id);
  }
}

export function maxBytesForPurpose(purpose: MediaPurpose): number {
  return purpose === "product_video" ? MAX_VIDEO_BYTES : purpose === "delivery_kyc" ? MAX_KYC_BYTES : MAX_IMAGE_BYTES;
}

export function isMimeAllowedForPurpose(purpose: MediaPurpose, mime: string): boolean {
  if (purpose === "product_video") return mime.startsWith("video/");
  return mime.startsWith("image/");
}

export function sanitizeFilename(filename: string): string {
  const basename = filename.replace(/\\/g, "/").split("/").pop() || "upload";
  const safe = basename.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 180);
  return safe || "upload";
}

/** Detect only the formats the current upload surfaces claim to support. */
export function detectSupportedMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp" && /^(avif|avis)$/.test(buffer.toString("ascii", 8, 12))) return "image/avif";

  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp") {
    const brand = buffer.toString("ascii", 8, 12);
    return brand === "qt  " ? "video/quicktime" : "video/mp4";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 11) === "AVI") return "video/x-msvideo";
  if (buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    const header = buffer.subarray(0, Math.min(buffer.length, 4096)).toString("latin1").toLowerCase();
    if (header.includes("webm")) return "video/webm";
    if (header.includes("matroska")) return "video/x-matroska";
  }
  return null;
}
