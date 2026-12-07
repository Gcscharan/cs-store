# Database and persistence audit

- MongoDB 7 `rs0` is healthy and reachable from backend; database `cps-store`; named `dream_mongodb_data` mounted at `/data/db`. One-shot `mongo-init` exited successfully. Read-only counts by audit agent: products 6, orders 0, users 1, OTP rows 1 (counts only; no row details exposed).
- PostgreSQL 16 responds to read-only `SELECT 1`; database `vyaparsetu`; 11 migrations through `011_identity_challenges.sql`; identity tables exist; `dream_postgres_data` persists `/var/lib/postgresql/data`.
- Redis 7 responds to PONG; `dream_redis_data` persists `/data`.
- Restart persistence is configured with named volumes; no restart/data-loss experiment was performed.
- Main login/signup OTP remains in Mongo `Otp`; PostgreSQL `identity_otps` serves separate repository paths. Identity is hybrid, not fully migrated.
- Main Compose overrides host Mongo URI with local `mongodb` service, so Docker data differs from local development configured to use an external DB. This is a likely source of “missing” local records, not data deletion.
- Security issue: Mongo (no auth), PostgreSQL and Redis are published on all host interfaces. Do not expose this stack to untrusted networks or use it as production.
- No backups, migrations, destructive commands or business writes were performed.
