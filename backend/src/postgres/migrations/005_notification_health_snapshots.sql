CREATE TABLE notification_health_snapshots (
 id TEXT PRIMARY KEY,
 overall DOUBLE PRECISION NOT NULL,
 status TEXT NOT NULL,
 outbox_score DOUBLE PRECISION NOT NULL DEFAULT 0,
 push_score DOUBLE PRECISION NOT NULL DEFAULT 0,
 receipts_score DOUBLE PRECISION NOT NULL DEFAULT 0,
 redis_score DOUBLE PRECISION NOT NULL DEFAULT 0,
 outbox_backlog DOUBLE PRECISION NOT NULL DEFAULT 0,
 recent_dead_letters DOUBLE PRECISION NOT NULL DEFAULT 0,
 recoveries_run DOUBLE PRECISION NOT NULL DEFAULT 0,
 escalations DOUBLE PRECISION NOT NULL DEFAULT 0,
 seconds_since_last_success DOUBLE PRECISION,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notification_health_snapshots_created_at_idx ON notification_health_snapshots(created_at);
