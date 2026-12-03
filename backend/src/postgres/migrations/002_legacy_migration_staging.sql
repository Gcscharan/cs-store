CREATE TABLE IF NOT EXISTS legacy_migration_checkpoints (
  source_name TEXT NOT NULL,
  collection_name TEXT NOT NULL,
  last_source_id TEXT,
  scanned_count BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (source_name, collection_name)
);

CREATE TABLE IF NOT EXISTS legacy_migration_records (
  source_name TEXT NOT NULL,
  collection_name TEXT NOT NULL,
  source_id TEXT NOT NULL,
  document JSONB NOT NULL,
  source_updated_at TIMESTAMPTZ,
  staged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (source_name, collection_name, source_id)
);

CREATE INDEX IF NOT EXISTS legacy_migration_records_collection_idx
  ON legacy_migration_records (collection_name, source_name);
