# Environment and credential hygiene audit

Static source inspection only. Credential values are intentionally redacted and are not reproduced here.

## Scope reviewed

- `backend/src/utils/sendEmailOTP.ts` (credential default and send behavior, including lines 7 and 26)
- `backend/src/utils/sendEmailSMTP.ts` (SMTP credential handling, line 8)
- `backend/src/config/validateEnv.ts` (required environment names and weak/default/exposed-value checks)
- `backend/src/index.ts` (active startup environment validation)
- `.gitignore` environment exclusions
- Tracked environment examples (`frontend/.env.example`); ignored local environment files were not opened or copied into the audit.

## Findings

1. **Hard-coded provider credential fallbacks exist in backend source.** `sendEmailOTP.ts` contains a Resend API-key fallback and `sendEmailSMTP.ts` contains a Gmail app-password fallback. The values are omitted from this report. These are production-source credential exposure risks even if a startup validator warns about them. Treat the provider credentials as compromised: revoke/rotate them with their providers and remove the source fallbacks in a separately authorized code change.
2. **The environment validator itself contains literal comparisons against exposed credential values.** `validateEnv.ts` lines 132–141 compares configured environment values to hard-coded exposed values and prints a remediation error. Those literals are not reproduced here. Keeping known credential material in another tracked source file still exposes it to repository history and scanners.
3. **The strict validator appears disconnected from startup.** `validateEnvironment()` is defined in `backend/src/config/validateEnv.ts`; a repository search found no caller. `backend/src/index.ts` instead calls its own `validateEnvironmentVariables()` during startup (line 194). Therefore the required-variable list and exposed-value checks in `validateEnv.ts` should not be assumed to block backend boot.
4. **Tracked examples and ignored runtime files differ.** The tracked file inventory contains `frontend/.env.example`; `backend/.env.example`, app examples, and local `.env*` paths are ignored by the current `.gitignore` patterns. Their local contents were not included. The repository-wide ignore rule also ignores generated `*.json`, including this audit's companion ledger and architecture data.
5. **The source has secret-like values in other integrations.** This report limits its claim to email/OTP provider fallbacks and validator comparisons. Review all credential-bearing utility files and Git history through a dedicated secret-scanning/remediation workflow. No secret values should be copied into architecture data, logs, or reports.

## Architecture status

| Capability | Evidence status | Notes |
|---|---|---|
| Environment variable validator | Source present, startup caller not found | Competing validation function exists in `index.ts` |
| Email OTP provider selection | Hard-coded fallbacks present | SMTP and Resend paths should require explicit runtime configuration |
| Secret rotation | Requires operational action | Rotation/remediation was not performed in this read-only audit |
| Environment examples | Partial | Only tracked frontend example identified; ignored local files not inspected |

## Verification required

- Confirm provider credential revocation/rotation with the account owners; do not infer rotation from source edits.
- Decide and implement a single startup validation entry point and fail-closed behavior for missing email credentials.
- Scan repository history and deployment secrets with an approved secret-scanning workflow.
- Confirm `.gitignore` conventions for intended shareable example files without committing local environment files.

No credential value is included in this report or its machine-readable coverage ledger.
