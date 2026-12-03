CREATE TABLE search_sessions (
 user_id TEXT NOT NULL, session_id TEXT NOT NULL,
 last_query TEXT NOT NULL DEFAULT '', last_products TEXT[] NOT NULL DEFAULT '{}',
 last_clicked_product TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,session_id)
);
CREATE INDEX search_sessions_retention_idx ON search_sessions(updated_at);
