import { MediaPurpose, NewMediaObject, PostgresMediaRepository } from "../PostgresMediaRepository";

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: "a7de2e16-e96d-4b83-9ba7-cdf5b6edb0a5",
    purpose: "profile_image" as MediaPurpose,
    owner_type: "customer",
    owner_id: "user-1",
    original_filename: "profile.jpg",
    sanitized_filename: "profile.jpg",
    mime_type: "image/jpeg",
    file_size: "4",
    checksum_sha256: "a".repeat(64),
    visibility: "public",
    created_at: new Date("2026-12-01T00:00:00Z"),
    deleted_at: null,
    content: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
    ...overrides,
  };
}

function input(): NewMediaObject {
  const id = "a7de2e16-e96d-4b83-9ba7-cdf5b6edb0a5";
  return {
    id,
    storageKey: id,
    purpose: "profile_image",
    ownerType: "customer",
    ownerId: "user-1",
    originalFilename: "profile.jpg",
    sanitizedFilename: "profile.jpg",
    mimeType: "image/jpeg",
    fileSize: 4,
    checksumSha256: "a".repeat(64),
    idempotencyKey: "upload-1",
    visibility: "public",
    content: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
  };
}

describe("PostgresMediaRepository", () => {
  it("writes binary content as a parameter and maps returned metadata", async () => {
    const saved = row();
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.startsWith("INSERT INTO media_objects")) return { rows: [saved], rowCount: 1 };
        return { rows: [], rowCount: 0 };
      }),
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client) } as any;
    const result = await new PostgresMediaRepository(pool).insertOrGet(input());

    expect(client.query).toHaveBeenCalledWith(expect.stringContaining("content"), expect.arrayContaining([input().content]));
    expect(result.media.id).toBe(saved.id);
    expect(result.media.fileSize).toBe(4);
    expect(result.duplicate).toBe(false);
    expect(client.release).toHaveBeenCalled();
  });

  it("returns the existing row when a retry hits an owner checksum conflict", async () => {
    const existing = row({ idempotency_key: "upload-1" });
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.startsWith("INSERT INTO media_objects")) return { rows: [], rowCount: 0 };
        if (sql.startsWith("SELECT * FROM media_objects")) return { rows: [existing], rowCount: 1 };
        return { rows: [], rowCount: 0 };
      }),
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client) } as any;
    const result = await new PostgresMediaRepository(pool).insertOrGet(input());

    expect(result.duplicate).toBe(true);
    expect(result.idempotencyConflict).toBe(false);
    expect(result.media.id).toBe(existing.id);
  });

  it("flags re-use of an idempotency key with different content", async () => {
    const existing = row({ idempotency_key: "upload-1", checksum_sha256: "b".repeat(64) });
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.startsWith("INSERT INTO media_objects")) return { rows: [], rowCount: 0 };
        if (sql.startsWith("SELECT * FROM media_objects")) return { rows: [existing], rowCount: 1 };
        return { rows: [], rowCount: 0 };
      }),
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client) } as any;
    const result = await new PostgresMediaRepository(pool).insertOrGet(input());

    expect(result.idempotencyConflict).toBe(true);
    expect(result.duplicate).toBe(false);
  });

  it("does not resurrect media or lose the conflict when its idempotency row was soft-deleted", async () => {
    const deleted = row({ idempotency_key: "upload-1", deleted_at: new Date("2026-12-02T00:00:00Z") });
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.startsWith("INSERT INTO media_objects")) return { rows: [], rowCount: 0 };
        if (sql.startsWith("SELECT * FROM media_objects")) {
          expect(sql).toContain("idempotency_key IS NOT NULL AND idempotency_key = $3");
          expect(sql).toContain("deleted_at IS NULL AND purpose = $4 AND checksum_sha256 = $5");
          return { rows: [deleted], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }),
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client) } as any;
    const result = await new PostgresMediaRepository(pool).insertOrGet(input());

    expect(result.media.deletedAt).toEqual(deleted.deleted_at);
    expect(result.duplicate).toBe(false);
    expect(result.idempotencyConflict).toBe(true);
  });
});
