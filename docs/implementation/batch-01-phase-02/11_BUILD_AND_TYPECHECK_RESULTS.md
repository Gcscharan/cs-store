# Build and Typecheck Results

| Gate | Result | Notes |
|---|---|---|
| Backend TypeScript | Pass | `npx tsc -p tsconfig.json --noEmit --pretty false` |
| Backend build wrapper | Blocked | Stops at `ci:check-paymentintent-transitions` for pre-existing reconciliation/scanner status mutations; TypeScript is not the failure. |
| Frontend TypeScript | Pass | `npm run typecheck` |
| Frontend package build | Blocked before bundling | Polling-discipline script rejects `setInterval` in `AdminNotificationAnalyticsPage.tsx`. |
| Vite production bundle | Pass | `npx vite build`; 3,144 modules transformed. |
| Mobile TypeScript | Pass | `npx tsc --noEmit` after workspace aliases and duplicate style-key fix. |
| Shared-utils/types/i18n package checks | Pass | Local source typechecks/builds reported by workspace agent. |
| Expo Android export | Blocked | Metro cannot resolve missing `apps/customer-app/src/assets/images/chocolates.png`. |
| `git diff --check` | Pass at scoped handoffs | Final repository-wide check is recorded in the final report. |
