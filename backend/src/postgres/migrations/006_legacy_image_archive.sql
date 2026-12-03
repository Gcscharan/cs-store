CREATE TABLE legacy_image_archive (
 source_key TEXT PRIMARY KEY,
 source_metadata JSONB NOT NULL,
 content BYTEA,
 checksum_sha256 TEXT,
 byte_size BIGINT,
 status TEXT NOT NULL CHECK(status IN ('pending','verified','failed')),
 attempts INTEGER NOT NULL DEFAULT 0,
 error_code TEXT,
 visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility='private'),
 archived_at TIMESTAMPTZ,
 CHECK(content IS NULL OR octet_length(content)=byte_size)
);
