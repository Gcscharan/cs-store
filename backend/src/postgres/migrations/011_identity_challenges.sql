CREATE TABLE identity_otps (
 id TEXT PRIMARY KEY,phone TEXT NOT NULL,email TEXT,otp TEXT NOT NULL CHECK(length(otp)=6),
 type TEXT NOT NULL CHECK(type IN ('payment','login','verification','signup')),
 order_id TEXT,payment_id TEXT,expires_at TIMESTAMPTZ NOT NULL,
 is_used BOOLEAN NOT NULL DEFAULT false,attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 3),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX identity_otps_phone_idx ON identity_otps(phone,type,is_used,created_at DESC);
CREATE INDEX identity_otps_email_idx ON identity_otps(email,type,is_used,created_at DESC);
CREATE INDEX identity_otps_expiry_idx ON identity_otps(expires_at);
CREATE TABLE pending_registrations (
 id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL,password_hash TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX pending_registrations_phone_idx ON pending_registrations(phone);
CREATE INDEX pending_registrations_email_idx ON pending_registrations(email);
CREATE INDEX pending_registrations_expiry_idx ON pending_registrations(expires_at);
CREATE TABLE pending_registration_addresses (
 id TEXT PRIMARY KEY,registration_id TEXT NOT NULL REFERENCES pending_registrations(id) ON DELETE CASCADE,
 position INTEGER NOT NULL,label TEXT NOT NULL,address_line TEXT NOT NULL,city TEXT NOT NULL,state TEXT NOT NULL,
 pincode TEXT NOT NULL,phone TEXT NOT NULL,lat DOUBLE PRECISION NOT NULL,lng DOUBLE PRECISION NOT NULL,
 UNIQUE(registration_id,position)
);
