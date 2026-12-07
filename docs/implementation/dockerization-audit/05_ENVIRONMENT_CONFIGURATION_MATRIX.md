# Environment configuration matrix

Secrets were not copied into this report. Compose interpolation and `env_file` are distinct sources: `${...}` reads shell/project-root `.env`; backend `env_file` injects `backend/.env`.

| Variables | Consumer | Source | Status |
|---|---|---|---|
| `NODE_ENV`, `PORT` | backend | compose environment; defaults development/5002 | runtime confirmed |
| `MONGODB_URI`, `REDIS_URL`, `POSTGRES_URL` | backend | compose overrides service hostnames | correct for Docker network |
| JWT keys, SMS/email/payment/maps/OAuth credentials | backend | backend `.env` | presence only; values not reported |
| `MOCK_OTP` | backend | backend `.env` | true in current dev; unsafe in production |
| `FRONTEND_URL`, `CORS_ORIGIN` | backend/socket | compose localhost origins | suitable local browser, not remote/LAN |
| `VITE_API_PROXY_TARGET` | web dev server | compose environment | backend service DNS, verified |
| `VITE_GOOGLE_MAPS_API_KEY`, `VITE_MAP_ID` | web client | frontend env/build | public client configuration; not runtime verified |
| `EXPO_PUBLIC_API_URL` | Expo app | app `.env`/EAS | dev examples use stale port 5001/static host; must be host-reachable 5002 |
| `POSTGRES_USER`, `POSTGRES_DB`, local password, `MONGO_DB_NAME` | compose databases | shell/root `.env` or defaults | not read from backend `.env`; local weak defaults only |
| Qdrant/embedding service URLs | backend optional features | backend env/default | corresponding service absent in default stack |

`.env.example` files contain stale origins/ports. Production overlay inherits local backend env_file; split production secret injection before deployment.
