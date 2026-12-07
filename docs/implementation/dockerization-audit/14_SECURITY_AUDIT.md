# Security audit

## Findings

- Development login/signup OTP log is limited to `NODE_ENV=development` and `MOCK_OTP=true`; still sensitive and must stay on isolated dev logs.
- OTP diagnostics were narrowed to explicit local mock mode; auth mock response omits code, payment diagnostics require development mock, delivery resend includes code only in tests. Continue to review every OTP path.
- Hard-coded provider credential material was removed from identified email utilities and replaced with environment configuration. Revoke/rotate those credentials before production; no provider was called.
- MongoDB without auth and PostgreSQL/Redis bind to all host interfaces in dev Compose. Production exposure is unacceptable.
- Production overlay inherits local `backend/.env`; does not establish independent secret injection.
- Compose declares Docker `local` log rotation, pending container recreation. Worker logger includes whole job payload.
- No real payments/refunds/notifications, secret values, migrations, or customer data were used/printed by this audit.

Production security readiness: **not ready**.
