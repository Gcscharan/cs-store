import { Pool, PoolClient } from "pg";

export type MediaPurpose = "product_image" | "product_video" | "profile_image" | "review_image" | "delivery_kyc";
export type MediaOwnerType = "customer" | "admin" | "delivery";
export type MediaVisibility = "public" | "private";

export interface NewMediaObject {
  id: string;
  storageKey: string;
  purpose: MediaPurpose;
  ownerType: MediaOwnerType;
  ownerId: string;
  originalFilename: string;
  sanitizedFilename: string;
  mimeType: string;
  fileSize: number;
  checksumSha256: string;
  idempotencyKey?: string;
  visibility: MediaVisibility;
  content: Buffer;
}

export interface MediaMetadata {
  id: string;
  purpose: MediaPurpose;
  ownerType: MediaOwnerType;
  ownerId: string;
  originalFilename: string;
  sanitizedFilename: string;
  mimeType: string;
  fileSize: number;
  checksumSha256: string;
  visibility: MediaVisibility;
  createdAt: Date;
  deletedAt: Date | null;
}

export interface StoredMedia extends MediaMetadata {
  content: Buffer;
}

export interface MediaInsertResult {
  media: MediaMetadata;
  duplicate: boolean;
  idempotencyConflict: boolean;
}

export interface MediaRepository {
  insertOrGet(input: NewMediaObject): Promise<MediaInsertResult>;
  findById(id: string): Promise<StoredMedia | null>;
  findMetadataById(id: string): Promise<MediaMetadata | null>;
  softDelete(id: string): Promise<MediaMetadata | null>;
}

function metadata(row: any): MediaMetadata {
  return {
    id: row.id,
    purpose: row.purpose,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    originalFilename: row.original_filename,
    sanitizedFilename: row.sanitized_filename,
    mimeType: row.mime_type,
    fileSize: Number(row.file_size),
    checksumSha256: row.checksum_sha256,
    visibility: row.visibility,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  };
}

export class PostgresMediaRepository implements MediaRepository {
  constructor(private readonly pool: Pool) {}

  async insertOrGet(input: NewMediaObject): Promise<MediaInsertResult> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query(
        `INSERT INTO media_objects (
          id, storage_key, purpose, owner_type, owner_id, original_filename,
          sanitized_filename, mime_type, file_size, checksum_sha256,
          idempotency_key, visibility, content
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
        ON CONFLICT DO NOTHING RETURNING *`,
        [input.id, input.storageKey, input.purpose, input.ownerType, input.ownerId,
          input.originalFilename, input.sanitizedFilename, input.mimeType, input.fileSize,
          input.checksumSha256, input.idempotencyKey || null, input.visibility, input.content],
      );

      if (inserted.rows[0]) {
        await client.query("COMMIT");
        return { media: metadata(inserted.rows[0]), duplicate: false, idempotencyConflict: false };
      }

      const existing = await client.query(
        `SELECT * FROM media_objects
         WHERE owner_type = $1 AND owner_id = $2
           AND ((idempotency_key IS NOT NULL AND idempotency_key = $3)
             OR (deleted_at IS NULL AND purpose = $4 AND checksum_sha256 = $5))
         ORDER BY CASE WHEN idempotency_key = $3 THEN 0 ELSE 1 END
         LIMIT 1 FOR UPDATE`,
        [input.ownerType, input.ownerId, input.idempotencyKey || null, input.purpose, input.checksumSha256],
      );
      await client.query("COMMIT");
      if (!existing.rows[0]) throw new Error("Media uniqueness conflict without a matching row");
      const row = existing.rows[0];
      // Idempotency keys are unique for the owner's lifetime, including after
      // soft deletion. Never turn a retry into resurrection of deleted media.
      const idempotencyConflict = Boolean(
        input.idempotencyKey && row.idempotency_key === input.idempotencyKey &&
        (row.deleted_at !== null || row.checksum_sha256 !== input.checksumSha256),
      );
      return { media: metadata(row), duplicate: !idempotencyConflict, idempotencyConflict };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async findById(id: string): Promise<StoredMedia | null> {
    const result = await this.pool.query("SELECT * FROM media_objects WHERE id = $1 AND deleted_at IS NULL", [id]);
    const row = result.rows[0];
    return row ? { ...metadata(row), content: row.content } : null;
  }

  async findMetadataById(id: string): Promise<MediaMetadata | null> {
    const result = await this.pool.query(
      `SELECT id, purpose, owner_type, owner_id, original_filename, sanitized_filename,
              mime_type, file_size, checksum_sha256, visibility, created_at, deleted_at
       FROM media_objects WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return result.rows[0] ? metadata(result.rows[0]) : null;
  }

  async softDelete(id: string): Promise<MediaMetadata | null> {
    const result = await this.pool.query(
      `UPDATE media_objects SET deleted_at = now(), updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL RETURNING *`,
      [id],
    );
    return result.rows[0] ? metadata(result.rows[0]) : null;
  }
}
