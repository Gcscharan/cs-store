CREATE TABLE app_users (
 id TEXT PRIMARY KEY,
 name VARCHAR(100), phone TEXT NOT NULL UNIQUE CHECK(phone ~ '^[6-9][0-9]{9}$'),
 email TEXT, avatar TEXT, password_hash TEXT,
 role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin','delivery')),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('pending','active','suspended')),
 is_deleted BOOLEAN NOT NULL DEFAULT false, deleted_at TIMESTAMPTZ,
 notification_preferences JSONB NOT NULL DEFAULT '{}',
 app_language TEXT NOT NULL DEFAULT 'English', preferred_language TEXT NOT NULL DEFAULT 'English',
 is_profile_complete BOOLEAN NOT NULL DEFAULT false, mobile_verified BOOLEAN NOT NULL DEFAULT false,
 push_token TEXT, expo_push_token TEXT,
 loyalty_points NUMERIC NOT NULL DEFAULT 0,
 loyalty_tier TEXT NOT NULL DEFAULT 'bronze' CHECK(loyalty_tier IN ('bronze','silver','gold','platinum')),
 referral_code TEXT UNIQUE, referred_by TEXT REFERENCES app_users(id) DEFERRABLE INITIALLY DEFERRED,
 last_login_at TIMESTAMPTZ, total_orders BIGINT NOT NULL DEFAULT 0,
 completed_orders BIGINT NOT NULL DEFAULT 0, cancelled_orders BIGINT NOT NULL DEFAULT 0,
 total_spent NUMERIC NOT NULL DEFAULT 0, average_order_value NUMERIC NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX app_users_email_idx ON app_users(email);
CREATE INDEX app_users_deleted_idx ON app_users(is_deleted,deleted_at);
CREATE INDEX app_users_referrer_idx ON app_users(referred_by);
CREATE TABLE user_addresses (
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
 position INTEGER NOT NULL CHECK(position>=0), name TEXT NOT NULL DEFAULT '',label TEXT NOT NULL,
 pincode TEXT NOT NULL,city TEXT NOT NULL,state TEXT NOT NULL,
 postal_district TEXT NOT NULL,admin_district TEXT NOT NULL,address_line TEXT NOT NULL,
 phone TEXT NOT NULL DEFAULT '',lat DOUBLE PRECISION NOT NULL,lng DOUBLE PRECISION NOT NULL,
 is_default BOOLEAN NOT NULL DEFAULT false,is_geocoded BOOLEAN NOT NULL DEFAULT false,
 coords_source TEXT NOT NULL DEFAULT 'unresolved' CHECK(coords_source IN ('manual','saved','geocoded','pincode','unresolved')),
 validation_source TEXT NOT NULL DEFAULT 'manual' CHECK(validation_source IN ('manual','gps')),
 gps_accuracy DOUBLE PRECISION, UNIQUE(user_id,position)
);
CREATE TABLE user_oauth_identities (
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
 provider TEXT NOT NULL CHECK(provider='google'),provider_id TEXT NOT NULL,
 position INTEGER NOT NULL,UNIQUE(user_id,position)
);
CREATE INDEX user_oauth_lookup_idx ON user_oauth_identities(provider,provider_id);
CREATE TABLE user_delivery_profiles (
 user_id TEXT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
 phone TEXT NOT NULL,vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('bike','car','cycle','scooter','walking')),
 assigned_areas TEXT[] NOT NULL DEFAULT '{}',aadhar_or_id TEXT,
 approved_at TIMESTAMPTZ,approved_by TEXT REFERENCES app_users(id) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE user_delivery_documents (
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES user_delivery_profiles(user_id) ON DELETE CASCADE,
 position INTEGER NOT NULL,type TEXT NOT NULL,url TEXT NOT NULL,uploaded_at TIMESTAMPTZ NOT NULL,
 UNIQUE(user_id,position)
);
