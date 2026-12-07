# Development startup guide

From repository root, start the normal Docker development stack:

```bash
docker compose up --build
```

Detached mode: `docker compose up --build -d`; logs: `docker compose logs -f backend` (or frontend/mongodb/postgres/redis). Open `http://localhost:5173`; API is published at `http://localhost:5002`. Use only local test accounts and mocked providers. To retrieve mock login/signup codes, ensure development `MOCK_OTP=true`, request via UI, then run `docker compose logs -f backend | grep '\[MOCK OTP\]'`.

Current stack had to be recreated once after its backend container lost its network: `docker compose up -d --no-deps --force-recreate backend`. Do not use legacy `docker-compose.dev.yml` alongside the default stack; it has conflicting ports and different databases. Do not use prod compose; it is invalid. Mobile devices must use host LAN IP + port 5002 (configured per device), not `backend` DNS; this has not been device-tested.
