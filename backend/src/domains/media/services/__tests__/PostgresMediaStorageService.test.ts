import crypto from "crypto";
import { MediaRepository, MediaInsertResult, NewMediaObject, StoredMedia, MediaMetadata } from "../../repositories/PostgresMediaRepository";
import {
  detectSupportedMime,
  MediaStorageService,
  MediaValidationError,
  sanitizeFilename,
} from "../PostgresMediaStorageService";

class InMemoryMediaRepository implements MediaRepository {
  readonly inserts: NewMediaObject[] = [];
  readonly records = new Map<string, any>();
  nextResult?: MediaInsertResult;

  async insertOrGet(input: NewMediaObject): Promise<MediaInsertResult> {
    this.inserts.push(input);
    if (this.nextResult) return this.nextResult;
    const media = {
      id: input.id,
      purpose: input.purpose,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      originalFilename: input.originalFilename,
      sanitizedFilename: input.sanitizedFilename,
      mimeType: input.mimeType,
      fileSize: input.fileSize,
      checksumSha256: input.checksumSha256,
      visibility: input.visibility,
      createdAt: new Date(),
      deletedAt: null,
    };
    this.records.set(media.id, { ...media, content: input.content });
    return { media, duplicate: false, idempotencyConflict: false };
  }

  async findById(id: string): Promise<StoredMedia | null> {
    return this.records.get(id) || null;
  }

  async findMetadataById(id: string): Promise<MediaMetadata | null> {
    const record = this.records.get(id);
    if (!record) return null;
    const { content: _content, ...metadata } = record;
    return metadata;
  }

  async softDelete(id: string): Promise<MediaMetadata | null> {
    return this.findMetadataById(id);
  }
}

describe("PostgreSQL media storage validation", () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01]);

  it("detects image bytes, hashes content, and sanitizes path-like filenames", async () => {
    const repository = new InMemoryMediaRepository();
    const service = new MediaStorageService(repository);
    const result = await service.store({
      bytes: jpeg,
      claimedMimeType: "image/jpeg",
      originalFilename: "../../family photo.jpg",
      purpose: "profile_image",
      ownerType: "customer",
      ownerId: "0123456789abcdef01234567",
    });

    expect(detectSupportedMime(jpeg)).toBe("image/jpeg");
    expect(repository.inserts[0].checksumSha256).toBe(crypto.createHash("sha256").update(jpeg).digest("hex"));
    expect(repository.inserts[0].sanitizedFilename).toBe("family_photo.jpg");
    expect(result.media.visibility).toBe("public");
  });

  it("stores KYC documents as private media", async () => {
    const repository = new InMemoryMediaRepository();
    const service = new MediaStorageService(repository);
    await service.store({
      bytes: jpeg,
      claimedMimeType: "image/jpeg",
      originalFilename: "aadhaar.jpg",
      purpose: "delivery_kyc",
      ownerType: "delivery",
      ownerId: "delivery-user-id",
    });
    expect(repository.inserts[0].visibility).toBe("private");
  });

  it("rejects MIME spoofing even when the client claims an allowed type", async () => {
    const service = new MediaStorageService(new InMemoryMediaRepository());
    await expect(service.store({
      bytes: Buffer.from("not an image"),
      claimedMimeType: "image/jpeg",
      originalFilename: "bad.jpg",
      purpose: "profile_image",
      ownerType: "customer",
      ownerId: "user-1",
    })).rejects.toBeInstanceOf(MediaValidationError);
  });

  it("rejects idempotency key format and oversize media", async () => {
    const repository = new InMemoryMediaRepository();
    const service = new MediaStorageService(repository);
    await expect(service.store({
      bytes: jpeg,
      claimedMimeType: "image/jpeg",
      originalFilename: "ok.jpg",
      purpose: "profile_image",
      ownerType: "customer",
      ownerId: "user-1",
      idempotencyKey: "spaces are invalid",
    })).rejects.toBeInstanceOf(MediaValidationError);
    await expect(service.store({
      bytes: Buffer.concat([jpeg, Buffer.alloc(10 * 1024 * 1024)]),
      claimedMimeType: "image/jpeg",
      originalFilename: "large.jpg",
      purpose: "profile_image",
      ownerType: "customer",
      ownerId: "user-1",
    })).rejects.toBeInstanceOf(MediaValidationError);
    expect(repository.inserts).toHaveLength(0);
  });

  it("returns idempotent duplicate outcomes from the repository", async () => {
    const repository = new InMemoryMediaRepository();
    const metadata = {
      id: "a7de2e16-e96d-4b83-9ba7-cdf5b6edb0a5",
      purpose: "profile_image" as const,
      ownerType: "customer" as const,
      ownerId: "user-1",
      originalFilename: "same.jpg",
      sanitizedFilename: "same.jpg",
      mimeType: "image/jpeg",
      fileSize: jpeg.length,
      checksumSha256: crypto.createHash("sha256").update(jpeg).digest("hex"),
      visibility: "public" as const,
      createdAt: new Date(),
      deletedAt: null,
    };
    repository.nextResult = { media: metadata, duplicate: true, idempotencyConflict: false };
    const result = await new MediaStorageService(repository).store({
      bytes: jpeg,
      claimedMimeType: "image/jpeg",
      originalFilename: "same.jpg",
      purpose: "profile_image",
      ownerType: "customer",
      ownerId: "user-1",
    });
    expect(result.duplicate).toBe(true);
    expect(result.media.id).toBe(metadata.id);
  });

  it("strips path traversal and control characters from filenames", () => {
    expect(sanitizeFilename("..\\..\\my\nimage.jpg")).toBe("my_image.jpg");
    expect(sanitizeFilename("../../")).toBe("upload");
  });
});
