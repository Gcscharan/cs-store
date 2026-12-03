CREATE TABLE IF NOT EXISTS pincodes (
  legacy_id TEXT PRIMARY KEY,
  pincode CHAR(6) NOT NULL UNIQUE CHECK (pincode ~ '^[0-9]{6}$'),
  state TEXT NOT NULL CHECK (length(trim(state)) > 0),
  district TEXT,
  taluka TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pincodes_state_district_idx ON pincodes (state, district);
