# Payment recovery, reconciliation and operational guards

Static source review of payment scanning/recovery code and its route wiring. No scanner was run against MongoDB or Razorpay. Runtime activation is described only where `backend/src/index.ts` imports and calls the initializer.

## Route surface and authorization

`backend/src/createApp.ts` imports and mounts all of the following beneath `/api`:

| Effective path | Method | Router/controller | Guard |
|---|---|---|---|
| `/api/internal/payments/reconciliation` | GET | `routes/internalPaymentsReconciliation.ts` → `paymentsReconciliation.controller.ts` | JWT, admin role, audit log |
| `/api/internal/payments/reconciliation.csv` | GET | same | JWT, admin role, audit log |
| `/api/internal/payments/recovery/:paymentIntentId/action` | POST | `routes/internalPaymentsRecovery.ts` → `paymentRecovery.controller.ts` | JWT, admin role, audit log |
| `/api/internal/payments/recovery-suggestion` | GET | `routes/internalPaymentRecoverySuggestion.ts` → suggestion controller | JWT, admin role, audit log |
| `/api/internal/payments/recovery-execute/:paymentIntentId` | POST | `routes/internalPaymentRecoveryExecute.ts` → execution controller | JWT, admin role, audit log |
| `/api/internal/payments/verify` | GET | payment verification route/controller | JWT, admin role, audit log |
| `/api/internal/payment-health` | GET | health service | JWT, admin role |
| `/api/internal/payment-readiness` | GET | health service | No auth; returns dependency readiness booleans |

There are **two distinct admin mutation endpoints** for recovery. The older `/recovery/:id/action` route calls `runPaymentRecoveryAction`; it accepts `MARK_VERIFYING`, `MARK_RECOVERABLE`, and `LOCK_PERMANENTLY`, requires a reason of at least 10 characters, and writes `PaymentRecoveryAudit` in a Mongo transaction. It has no explicit recovery kill-switch check in its controller/service. The newer `/recovery-execute/:id` route allows only `MARK_VERIFYING` and `MARK_RECOVERABLE`, requires a 15-character reason plus the exact confirmation string `YES_I_UNDERSTAND_THIS_CHANGES_STATE`, and checks both `PAYMENT_AUTO_RECOVERY_ENABLED=true` and `PAYMENT_RECOVERY_EXECUTION_ENABLED` (default true). It writes a separate `PaymentRecoveryExecutionAudit` transactionally. The UI hook in `frontend/src/admin/ops/payments/recovery/hooks.ts` calls the newer route; the React Native admin API exposes the older action route.

Both APIs are role gated at the router. The recovery-execute service rejects paid orders, terminal intents, locked intents, invalid action/status combinations and invalid ObjectIds. The older service rejects captured intents, paid orders, and modifying a locked intent (except permanent lock). Both retain admin identity/reason and before/after status, but the two audit models and reason rules differ.

The suggestion endpoint accepts exactly one of `orderId` or `paymentIntentId`; validates ObjectId and returns 400/404 where invalid/missing. If an intent is locked it returns `NO_ACTION`. Otherwise it invokes internal gateway verification, maps discrepancy to a suggestion, and sets `canAutoExecute` only when `PAYMENT_AUTO_RECOVERY_ENABLED=true` and the guarded action/status is executable. “Auto” here is a recommendation/UI capability; this review found no autonomous worker executing these suggestions. `GATEWAY_FAILED` recommends `LOCK_PERMANENTLY`, but the newer execution endpoint does not accept that action.

## Runtime-started scanners and independent loops

`backend/src/index.ts` starts these outside tests after Mongo transaction capability is asserted:

1. `startStuckPaymentScanner()` — immediate scan, then every 5 minutes.
2. `initializePaymentReconciliation()` — immediate scan, then every 5 minutes by default.
3. `initializeRefundReconciliation()` — immediate scan, then every 5 minutes by default.
4. `startReconciliationSystem()` — scheduled ledger consistency (60 minutes), zombie recovery (15 minutes), idempotency audit (60 minutes), and daily summary (01:00 UTC by default). Startup invokes it without config, so the default `LogAlertChannel` is used.

These are overlapping but separate reconciliation systems, not one scanner. Each has different queries, thresholds, result records, and retry/alert semantics. Startup call sites are the evidence they are intended to run; no runtime scheduler execution was performed.

### Stuck intent scanner

`stuckPaymentScanner.ts` scans at most 100 Razorpay intents per five-minute pass in `CREATED`, `GATEWAY_ORDER_CREATED`, `PAYMENT_PROCESSING`, or `PAYMENT_RECOVERABLE`, ordered by least-recent `lastScannedAt`. It skips locked/captured/paid-order intents. Age is measured from `updatedAt`:

- `CREATED` older than 10 minutes → `PAYMENT_RECOVERABLE`.
- `GATEWAY_ORDER_CREATED` older than 15 minutes → `PAYMENT_RECOVERABLE`.
- `PAYMENT_PROCESSING` older than 30 minutes → `VERIFYING`.
- `PAYMENT_RECOVERABLE` older than 24 hours → lock with `STALE_PAYMENT_24H`.
- Passed `expiresAt` → CAS-like lock claim with `EXPIRY_ENFORCEMENT`, transactionally set intent `EXPIRED`/payment state `FAILED`, release active inventory reservations and set a still-pending order payment status to `FAILED`. On transaction failure it unlocks the intent for a later scan.

Each pass caps work at 100 and sleeps 50ms between entries. Status changes generally use conditional updates/version increments. The expiry status update itself does not visibly increment `version`. A thrown exception aborts the whole pass (caught by interval wrapper); the outer initializer logs and retries on the next interval, but this scanner has no consecutive-failure fatal threshold.

### Captured-payment reconciliation

`paymentReconciliationService.ts` scans at most 100 nonterminal intents with a gateway order ID and `updatedAt` older than 5 minutes every 5 minutes. It queries Razorpay for payments, chooses the first item after sorting all payments by newest `created_at`, and then:

- If the order is already PAID, advances `lastScannedAt` and skips.
- If Razorpay reports `captured`, opens a Mongo transaction, reserves/commits inventory from order items, then builds a synthetic `PAYMENT_CAPTURED` webhook using the actual amount in paise and calls `processRazorpayWebhook` with internal bypass headers. This reuses webhook idempotency/finalization.
- If status is `failed`, version-checks the intent transition to FAILED and marks an order FAILED only while payment status remains PENDING.
- If status is `authorized`, `created`, or `refunded`, takes no action.

Missing credentials count every candidate as an error for that pass. Fetch errors are caught and normalized to `null`, so the intent remains eligible. The selected “latest” payment may mask an earlier captured payment if a later payment has a different state; the implementation does not filter for captured/failed before selecting. If no payment is returned, the code does not update `lastScannedAt`, so repeatedly eligible items may be reconsidered. Verify intended behavior under a large stuck backlog.

After 10 consecutive thrown scan failures the service logs fatal and calls `process.exit(1)`. Errors handled internally per intent do not necessarily increment this consecutive loop-failure count.

### Refund reconciliation

`refundReconciliationService.ts` scans up to 100 `PROCESSING` refund requests older than 2 minutes, every 5 minutes. It fetches a payment’s refunds through a read-only Razorpay client, matches first by `notes.refundRequestId` or falls back to equal amount in paise plus `processed` status, and calls `markRefundCompleted`. The refund service’s ledger dedupe/idempotency is intended to make webhook/scanner races safe. Missing credentials mark the whole batch as errors; missing order payment ID is logged and left unresolved. It sleeps 100ms between items. Ten consecutive thrown loop failures cause process exit. This path completes local state only; it does not create refunds at Razorpay.

### Scheduled reconciliation orchestrator

`reconciliationOrchestrator.ts` schedules four subservices. It creates `ReconciliationRun` lock records and skips an active same-service run started within twice the schedule interval. Startup marks older RUNNING rows as ABANDONED. On each scanner success it persists `ReconciliationReport`, sends an alert, and marks run COMPLETED; scanner failures mark run FAILED, rethrow and count consecutive failures. Default maximum is 10 consecutive failures before `process.exit(1)`. The three scanners run on setInterval; daily summary uses a recursive setTimeout targeting UTC hour 1. There is no immediate scan of those three interval jobs at startup.

The default alert channel writes severity/counts to application logs only. The `AlertChannel` is injectable in code, but `index.ts` calls `startReconciliationSystem()` without config, so no external Slack/PagerDuty route is wired at this call site.

The ledger scanner reads PAID orders within a 48-hour lookback (cursor batches 200) and cross-checks Razorpay, PaymentIntent, Order, and CAPTURE ledger. It detects FALSE_PAID, PARTIAL_CAPTURE, MISSING_LEDGER, AMOUNT_MISMATCH (>1 paise tolerance), and PI_STATUS_MISMATCH, plus reverse/orphan findings in its other scan direction. Critical false-paid/amount anomalies alert immediately; other findings alert at run completion. Corrective writes use `applyFix` and `ReconciliationAuditLog`. The idempotency auditor is read-only on Orders and records missing/malformed UUID-v4 idempotency key, duplicate `(userId,key)`, and same cart hash within five minutes as review findings.

## Recovery of crashed gateway-order creation

The zombie scanner targets intents where `gatewayCreateAttemptedAt` exists but `gatewayOrderId` is missing, attempts <3, nonterminal and unlocked. It takes batches of 100, sorted least recently scanned; an atomic attempt-count update acts as a concurrent claim. It queries Razorpay orders by receipt/idempotency key with up to three calls delayed 500/1000/2000ms:

- Gateway order found: link `gatewayOrderId`, status → `GATEWAY_ORDER_CREATED`.
- No order after >10 minutes: status → `PAYMENT_RECOVERABLE`.
- No order within 10 minutes: skip/advance scan time.
- Effective attempt count ≥3 or age >30 minutes: status → FAILED, lock with `ZOMBIE_MAX_RETRIES`, and mark only a pending order FAILED.

This scanner uses `applyFix`’s unique dedupe key and audit log. However the link and recoverable handlers mutate `PaymentIntent` **before** writing the audit record, unlike the permanent failure path which writes the audit first and applies changes inside the fix callback. If audit persistence fails after those prewrites, the data change has occurred without its reconciliation audit. `dryRun` is also not safe for the link/recoverable paths: the state mutation is performed before calling `applyFix(dryRun:true)`, so dry run suppresses only the callback (which is absent) and cannot undo the prewrite. The recoverable path does not check the update result before auditing/counting the fix, so a stale/concurrent update can be reported as recovered even when the update matched nothing.

The fix engine deduplicates by `${anomalyType}:${entityId}:${action}` using a unique index and writes audit first. A dry run stores effective action `NO_OP` but derives the dedupe key from the requested action. A subsequent non-dry-run of the same anomaly/entity/action may hit the existing unique key and skip the real fix. This can make dry-run audit records suppress a later repair; verify/repair dedupe design before relying on dry run operationally.

## Kill switches and flags

`config/killSwitches.ts` defines:

- `PAYMENTS_CREATE_INTENT_RAZORPAY_ENABLED`, default true; used by intent creation.
- `PAYMENT_RECOVERY_EXECUTION_ENABLED`, default true; used by the newer manual recovery execution endpoint.
- `REFUND_EXECUTION_ENABLED`, default true; used by refund initiation/execution controllers and service.
- `PAYMENTS_LEGACY_ROUTES_BLOCKED`, default false; the function is defined but no runtime source consumer was found in the searched `backend/src` tree. It does not currently establish that old routes are blocked.

The recovery suggestion/execution route also checks `PAYMENT_AUTO_RECOVERY_ENABLED` via an independent direct env parser. This variable defaults false (only exact case-insensitive `true` enables). It does not gate the legacy `recovery/:id/action` route, and its name can be read as automatic execution even though inspected backend behavior is suggestion/manual confirmed action.

## Health and readiness

`/api/internal/payment-health` is admin-only and returns 503 only for `unhealthy`; `degraded` returns 200. Score combines recent failed/stuck webhooks, PROCESSING refunds older than 30m, nonterminal intents older than one hour, and Mongo connection. Critical component floors can force degraded/unhealthy. Redis is not included in this health score. `/api/internal/payment-readiness` is unauthenticated and returns Mongo/Redis booleans; readiness is false if either is unavailable. It exposes dependency state but no credentials or customer data.

## State, data and side effects

- Payment mutations use Mongo `PaymentIntent`, `Order`, reservation models; recovery audits are split between `PaymentRecoveryAudit` and `PaymentRecoveryExecutionAudit`.
- Reconciliation run/report/daily summary/anomaly records use `ReconciliationRun`, `ReconciliationReport`, `DailyReconciliationSummary`, `ReconciliationAuditLog`.
- Scanner repairs may update order payment status, intent status/version/lock fields, inventory counters/reservations, and append ledger through webhook processor. Most scheduled scanners log results; reports persist only in orchestrator workflows.
- Concurrency tools include Mongo conditional updates, version checks, duplicate keys, `ReconciliationRun` overlap guards, and Razorpay/DB limiters. They are not shared uniformly across all scanner loops.

## Issues requiring verification or repair

1. Move zombie link/recoverable writes into `applyFix` callbacks; honor dryRun before all writes; check update match results before reporting success.
2. Ensure dry-run `NO_OP` dedupe records cannot preempt later actual fixes.
3. Confirm which of the two recovery POST APIs is canonical and whether the older one intentionally bypasses the new execution kill switches/confirmation phrase.
4. Confirm how suggested `LOCK_PERMANENTLY` is executed, since the new execution API only permits two status transitions.
5. Reconcile all repeated scanner intervals and alert/report ownership; establish expected load and starvation behavior.
6. Verify latest-payment selection in the five-minute reconciliation does not miss earlier captures.
7. Define handling for fetched Razorpay `refunded` status in payment reconciliation; this scanner takes no action for it.
8. Decide if production alerts should reach external on-call systems; startup currently uses log-only channel.
9. Define whether legacy route kill switch should be wired or removed; no source call site was found.
10. Confirm pending-order/reservation behavior when a scheduled scanner marks payment failed/expired.

## Reviewed-source coverage

The companion `extra-payments-recovery-coverage.json` lists source files reviewed for this bounded workstream. Runtime and provider behavior remain unverified.
