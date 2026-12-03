CREATE TABLE user_preferences (
 user_id TEXT NOT NULL, product_id TEXT NOT NULL,
 score DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK(score >= 0),
 click_count BIGINT NOT NULL DEFAULT 0 CHECK(click_count >= 0),
 last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,product_id)
);
CREATE INDEX user_preferences_score_idx ON user_preferences(user_id,score DESC);
CREATE INDEX user_preferences_retention_idx ON user_preferences(last_updated);
CREATE TABLE user_category_preferences (
 user_id TEXT NOT NULL, category TEXT NOT NULL,
 score DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK(score >= 0),
 product_count BIGINT NOT NULL DEFAULT 0 CHECK(product_count >= 0),
 last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,category)
);
CREATE INDEX user_category_preferences_score_idx ON user_category_preferences(user_id,score DESC);
CREATE INDEX user_category_preferences_retention_idx ON user_category_preferences(last_updated);
