CREATE TABLE IF NOT EXISTS legacy_migration_errors (
  source_name TEXT NOT NULL,
  collection_name TEXT NOT NULL,
  phase TEXT NOT NULL,
  source_id TEXT NOT NULL,
  error_code TEXT NOT NULL,
  error_message TEXT NOT NULL CHECK (length(error_message) <= 500),
  attempts INTEGER NOT NULL DEFAULT 1 CHECK (attempts > 0),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  PRIMARY KEY (source_name, collection_name, phase, source_id, error_code)
);

CREATE INDEX IF NOT EXISTS legacy_migration_errors_open_idx
  ON legacy_migration_errors (collection_name, phase, last_seen_at DESC)
  WHERE resolved_at IS NULL;
