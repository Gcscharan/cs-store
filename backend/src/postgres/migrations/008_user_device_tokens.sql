CREATE TABLE user_device_tokens (
 token TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 platform TEXT NOT NULL DEFAULT 'unknown' CHECK(platform IN ('ios','android','web','unknown')),
 last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX user_device_tokens_user_idx ON user_device_tokens(user_id,last_active_at DESC);
CREATE INDEX user_device_tokens_retention_idx ON user_device_tokens(last_active_at);
