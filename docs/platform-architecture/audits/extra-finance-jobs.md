# Finance, rider wallet, settlement jobs and COD reconciliation audit

Static source trace only. No database, scheduler or payout provider was invoked. This is scoped to finance reporting, rider earnings/wallet and settlement/COD paths, complementing `payments-finance.md`.

## Finance report routes and access

`backend/src/createApp.ts:205,312` imports and mounts `routes/internalFinanceReports.ts` under `/api/internal/finance`. `internalFinanceReports.ts` exposes health, revenue ledger, refund ledger, net revenue statement and gateway performance, each with JSON and CSV variants. Every route applies `authenticateToken`, `requireRole(["admin"])`, and `auditLog` before its handler. This slice is explicitly admin guarded.

Report query parsing accepts valid `from` and `to` dates; invalid/missing values return `400 INVALID_INPUT`. Date interval is inclusive `from`, exclusive `to`. Currency defaults to `INR`; the parser accepts any nonempty string. Limit defaults to 1000 for invalid/nonpositive values and clamps at 5000. Gateway is passed as uppercase string without an enum allowlist in the controller.

`financeReportsService.ts` reads `LedgerEntry` CAPTURE/REFUND entries and `CodCollection` by `collectedAt`. For events, it prefers `occurredAt` and falls back to `recordedAt`; results are built from source event rows and filtered by range/currency. Each collection query applies its own `limit`, so combined ledger plus COD source rows can exceed the nominal limit. Net statement repeats this data extraction pattern. Gateway performance loads `PaymentIntent` by `createdAt` and counts terminal status categories; capture rate is count weighted, not amount weighted. CSV responses have schema-version columns and standard escaped cell values.

`financeMetrics.ts` defines accounting semantics: gross revenue = all SALE rows (gateway captures plus COD collections), captured revenue = Razorpay subset, refunds recognized only after completion, net = gross - refunds, refund rate = refunds/gross or zero. Date output is UTC `YYYY-MM-DD`; totals round to two decimals. These are source formulas, not a confirmed accounting policy.

## GST report conflict

`getGstReport` aggregates delivered + paid orders created in `[from,to)`, unwinds invoice items and sums `cgstAmount`, `sgstAmount`, `igstAmount`, and `invoiceItems.totalAmount`. Its separately computed `orderCount` counts all delivered+paid orders whether invoice items exist, so revenue/tax can cover fewer orders than the count. An alternate `getGstReportFromOrderBreakdown` sums order-level `gstBreakdown` and `grandTotal`, a different revenue basis. The source does not establish which report is the authoritative filing basis. Finance ledger reports recognize capture/COD collection time instead of order creation time. Business/accounting decision required on revenue basis, delivery charge inclusion, event date, refunds, and which GST aggregator should be used.

## Rider earnings: two independent models

The delivery completion handler in `backend/src/domains/operations/controllers/deliveryOrderController.ts` calls `createDeliveryEarning` after OTP delivery. It chooses `order.earnings.deliveryFee || order.deliveryFee || 0` plus `order.earnings.tip || 0`. `deliveryEarningService.ts` skips amount <=0, creates a `DeliveryEarning` for `(orderId,deliveryBoyId)` with type `DELIVERY_COMMISSION`, status `credited`, then increments `DeliveryBoy.earnings`. Unique duplicate-key handling returns existing earning. However, record creation and the `DeliveryBoy.earnings` increment are separate DB calls, not a transaction: if the increment fails after create, retry hits duplicate and will not increment again. Delivery completion logs earning pipeline failures as nonblocking after order is already delivered. Socket event and notification/event bus fanout follow; some notification errors are swallowed/logged.

Separately, `RiderWalletService` has an append-only `WalletTransaction`/`RiderWallet` ledger with a hardcoded `DELIVERY_FEE = 30`. It defines `creditEarningForPrepaidDelivery` and `creditCodCollectedEarning`, but repository-wide call search outside `riderWalletService.ts` finds no callers. The active completion call uses `DeliveryEarning`, not these wallet functions. Therefore a confirmed rider earnings path is mapped, while wallet accrual wiring is not.

The wallet APIs are also unmounted in the inspected source: `riderWalletController.ts` contains `/delivery/wallet`, transaction, settle, settlement history and reconcile handlers, but no backend router imports that controller or references its handlers. `deliveryAuth.ts` mounts `/earnings` but not `/wallet/*`. A wallet UI or endpoint cannot be treated as live solely because controller/service files exist.

## Settlement algorithm and activation

`dailySettlementJob.ts` exports `startDailySettlementJob()` and schedules `30 18 * * *` (18:30 UTC, intended midnight IST). It queries all `RiderWallet` docs with `pendingBalance > 0` and settles sequentially, logging per-rider failures and continuing. Repository-wide reference search finds no call/import of `startDailySettlementJob`; automatic settlement is therefore not shown as activated.

`settleWallet(riderId)` opens a Mongo transaction, reads pending balance, collects pending transaction IDs from raw collection `wallettransactions`, uses raw `updateMany` to set those transactions COMPLETED (bypassing the model immutability hook), creates a COMPLETED SETTLEMENT transaction and immutable SettlementHistory row, then increments `balance` by amount and sets pendingBalance to zero. It returns the amount called “settled”; this moves value between two internal counters but source does not show bank/UPI payout execution, payout provider call, or settlement confirmation. The manual `settleWallet` controller would settle the authenticated rider's own wallet, but is itself not mounted by inspected routers. Concurrency handling and transactional semantics depend on Mongo replica-set transaction availability.

## COD collection and reconciliation

`createCodCollection` is mounted under `/api/delivery/orders/:orderId/cod-collection` with token + delivery role guard. It verifies approved rider, order assignment (rider ID or user ID match), nonterminal status, COD method, arrivedAt, and order status IN_TRANSIT or OUT_FOR_DELIVERY. Mode must be CASH or UPI, idempotencyKey is mandatory, and amount is the order `totalAmount` (finite and nonnegative). It creates immutable `CodCollection` with INR, actor, timestamp, mode, optional UPI reference/notes/device context. Unique `orderId` index prevents second collection. A duplicate order with matching idempotency key returns existing row (200); a different key returns 409. COD collection creation does not itself transition order to delivered or update payment status in the reviewed handler. Exact coupling to the subsequent delivery OTP completion transaction is not established here.

`reconcileCod(riderId)` scans only orders currently DELIVERED with paymentMethod cod and assigned via `deliveryBoyId`; it compares existence of `CodCollection` by order/actor against `WalletTransaction(type=COD_COLLECTED)` order IDs and logs mismatches. It returns counts/status but does not repair balances. No scheduled reconciler was found. Because wallet credit function has no caller in inspected repo, collection rows can systematically lack wallet credit records; whether reconciliation is exposed is also unresolved because its controller is unmounted.

## Source formulas and rule registry entries

| Rule | Exact implementation | Evidence / status |
|---|---|---|
| Wallet flat earning | `DELIVERY_FEE = 30`; prepaid and COD wallet helper each add ₹30 pending per unique order/rider transaction. | `services/riderWalletService.ts`; helper call sites not found. |
| Delivery commission | `amount = order deliveryFee + tip`; if `amount <= 0`, skip. | `services/deliveryEarningService.ts`; active delivery completion caller. |
| Settlement | `amount = wallet.pendingBalance`; then `balance += amount`, `pendingBalance = 0`. | `services/riderWalletService.ts`; no external payout shown. |
| Finance totals | `gross = captures + COD collections`; `net = gross - completed refunds`; `refundRate = refunds/gross`, else 0. | `domains/finance/financeMetrics.ts`. |
| Gateway capture rate | `successCount / (successCount + failedCount + pendingCount)`, or zero if none. | `domains/finance/financeMetrics.ts`; intent count rather than value. |
| CSV/report date range | `from <= timestamp < to`; UTC day grouping. | Finance report service/metrics. |

## Concrete gaps and decisions

1. `startDailySettlementJob` is defined but not started from the inspected entry points.
2. Rider wallet router/controller functions and wallet accrual helpers have no active wiring found; active delivery earnings use a separate model/counter.
3. “Settlement” only moves internal balances; real payout mechanism, recipient rails, fees, minimums, failure/retry and reconciliation need implementation/evidence.
4. COD collection is immutable/idempotent by order, but atomic order/payment state coupling is unproven. Collection mode (cash vs UPI), exact amount and UPI reference validation requirements need operational rules.
5. COD reconciliation is read-only and limited to delivered COD orders; no automated scheduling or repair flow found.
6. DeliveryEarning create plus DeliveryBoy earnings counter update is not in one transaction and duplicate recovery does not visibly repair a missed increment.
7. Hardcoded wallet ₹30 conflicts with commission derived from order deliveryFee + tip; the intended compensation model is a business decision.
8. Finance and GST reports use different data sources and recognition dates; specify the authoritative accounting and tax reporting basis.
9. Finance controller permits arbitrary currency strings and gateway values; determine whether schema validation/known-currency constraints are required.
10. Gateway capture rate is intent-count weighted; decide whether dashboard should report count or amount weighted conversion.

## Reviewed paths

- `backend/src/domains/finance/financeMetrics.ts`
- `backend/src/domains/finance/services/financeReportsService.ts`
- `backend/src/domains/finance/services/gstReportService.ts`
- `backend/src/domains/finance/controllers/internalFinanceReports.controller.ts`
- `backend/src/routes/internalFinanceReports.ts`
- `backend/src/createApp.ts` (finance route mount)
- `backend/src/jobs/dailySettlementJob.ts`
- `backend/src/services/riderWalletService.ts`
- `backend/src/services/deliveryEarningService.ts`
- `backend/src/controllers/riderWalletController.ts`
- `backend/src/models/CodCollection.ts`
- `backend/src/models/RiderWallet.ts`
- `backend/src/models/WalletTransaction.ts`
- `backend/src/models/SettlementHistory.ts`
- `backend/src/models/DeliveryEarning.ts`
- `backend/src/domains/operations/controllers/deliveryOrderController.ts` (earnings, COD collection/completion slices)
- `backend/src/routes/deliveryAuth.ts`

