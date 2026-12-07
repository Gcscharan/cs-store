# OTP root cause

The login/signup handler in `backend/src/domains/identity/controllers/authController.ts` creates an OTP Mongo record, then when `MOCK_OTP=true` returns from the mock branch before calling the SMS provider. Previously, that branch had no Docker-visible log; logs from `sms.ts` were not reached for this auth path. Also, Docker stdout is viewed with `docker compose logs`, not necessarily the original `npm run dev` terminal.

A development-only `[MOCK OTP]` log was added in the branch, gated by both `NODE_ENV=development` and `MOCK_OTP=true`. A request through the Docker API returned successfully and the matching backend log was observed. OTP expiry remains 10 minutes; verification selects the latest unused OTP of the inferred signup/login type, increments attempts up to three, and consumes a successful OTP. Repeated requests can make prior codes stale.

OTP diagnostics were narrowed to explicit local mock mode; auth mock response omits code, payment diagnostics require development mock, and delivery resend returns OTP only in tests. Hard-coded provider credentials were removed from the identified email utilities. Rotate/revoke those credentials before production; review any other call paths before release. See 14, 20.
