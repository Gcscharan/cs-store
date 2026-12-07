# Logging and debugging

## Commands

```bash
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f mongodb
docker compose logs -f postgres
docker compose logs -f redis
# filter development auth codes (MOCK_OTP=true, NODE_ENV=development only)
docker compose logs -f backend | grep '\[MOCK OTP\]'
```

Compose source now selects Docker’s `local` rotating log driver. Existing containers retain their previous driver until recreated. Health: `curl http://localhost:5002/api/health`; frontend proxy: `curl http://localhost:5173/api/health`.

Login/signup OTP root cause: mock handler returned before SMS console logger; now has an explicitly dev/mock-gated log. Audited OTP utility paths now only emit codes under explicit development mock mode; general logger/Sentry redaction remains incomplete. Do not treat all Docker logs as safe or enable mock OTP in production. Worker logs are in backend and currently can dump full job payloads. Configure log rotation and sanitize other paths before production.
