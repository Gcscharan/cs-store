CREATE TABLE IF NOT EXISTS media_objects (
  id UUID PRIMARY KEY,
  storage_key TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL CHECK (purpose IN (
    'product_image', 'product_video', 'profile_image', 'review_image', 'delivery_kyc'
  )),
  owner_type TEXT NOT NULL CHECK (owner_type IN ('customer', 'admin', 'delivery')),
  owner_id TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  sanitized_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN (
    'image/jpeg', 'image/png', 'image/webp', 'image/avif',
    'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/webm'
  )),
  file_size BIGINT NOT NULL CHECK (file_size > 0 AND file_size <= 52428800),
  checksum_sha256 CHAR(64) NOT NULL CHECK (checksum_sha256 ~ '^[a-f0-9]{64}$'),
  idempotency_key TEXT,
  visibility TEXT NOT NULL CHECK (visibility IN ('public', 'private')),
  content BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CHECK (octet_length(content) = file_size),
  CHECK (purpose <> 'delivery_kyc' OR visibility = 'private')
);

CREATE UNIQUE INDEX IF NOT EXISTS media_objects_owner_purpose_checksum_uq
  ON media_objects(owner_type, owner_id, purpose, checksum_sha256)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS media_objects_owner_idempotency_uq
  ON media_objects(owner_type, owner_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS media_objects_owner_created_idx
  ON media_objects(owner_type, owner_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS media_objects_active_created_idx
  ON media_objects(created_at DESC)
  WHERE deleted_at IS NULL;
