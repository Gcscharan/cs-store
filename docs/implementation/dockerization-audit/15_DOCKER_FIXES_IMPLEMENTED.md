# Docker fixes implemented during this audit

1. Added `[MOCK OTP]` log in login/signup mock branch, gated by `NODE_ENV=development` and `MOCK_OTP=true`. Verified generated code appeared in `docker compose logs backend` and was returned by the same local mock API.
2. Recreated the backend with Compose after inspection found the prior container detached from all Docker networks. Backend now joins `dream_vyaparsetu-network`; health/API/proxy/Redis recovered.

3. Restricted Mongo/PostgreSQL/Redis host publishing to loopback and selected Docker `local` rotating logs in Compose (effective after service recreation; current running containers were not restarted to avoid interrupting active local data).
4. Removed hard-coded SMTP/Resend credentials and raw OTP console logs from audited email helpers; credential rotation is still required.
5. Gated SMS/email mock code diagnostics to development + explicit mock mode; omitted login/signup OTP from API response; gated payment diagnostics; restricted delivery resend OTP in response to test environment.

No image rebuild was performed. No database migration or business-data write occurred in this audit. A mock OTP request was made against the test number to confirm the Docker log output.
