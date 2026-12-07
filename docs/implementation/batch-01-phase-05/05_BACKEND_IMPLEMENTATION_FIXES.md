# Backend implementation fixes

Updated 2026-12-07.

Confirmed production fix: restored `Order.socketVersion` to the schema because the socket emitter contract persists and increments it. The delivery socket focused suite passes 13/13. See Agent08's change and test report for exact paths.

Refund completion now passes the active transaction session to `appendLedgerEntry`, keeping the REFUND ledger write atomic with the RefundRequest transition. The missing session allowed a transaction retry to observe an out-of-transaction refund row and raise `OVER_REFUND`. Added rollback/retry coverage; the refund completion suite passes 3/3 and the final full suite is green.

Database fixture corrections, which do not change production behavior, are recorded in [`db-fixture-corrections.md`](db-fixture-corrections.md): invoice required phone, admin assignment order schema, and duplicate legacy ledger seeding. Their three isolated suites pass 28/28 tests.

Confirmed production fix: `OrderEventBroadcaster.broadcastOrderStatusChanged` now delegates to the canonical `DeliverySocketEmitter` instead of emitting only to `admin_room`. `orderStateService.ts` records `from` and `to` in `OrderEvent.payload` in the same transaction as the status transition, and `pollAndBroadcastPending` forwards those values. The broadcaster overlays the event's `to` into the reloaded order before emitting, because the current stored order may already have advanced by the time a delayed outbox event is polled. The canonical emitter maps `from` to `previousStatus`, `to` to `orderStatus`, increments `socketVersion`, computes `allowedActions`, and sends to the delivery, admin, and customer rooms, skipping rooms whose IDs are null.

The broadcaster test now asserts that the emitted order carries the expected `_id` and the outbox event's target status, instead of requiring object identity with a stale-state fixture. That correction preserves and strengthens the actual outbox delivery contract. No existing assertion was removed. Verification: `orderEventBroadcaster.test.ts` 6/6 and `deliverySocket.integration.test.ts` 13/13, 19 tests total.

Experiment guardrail baseline selection now follows the experiment's declared variant order rather than relying on Mongo `$group` result order. The guardrail test asserts the expected B latency violation and automatic stop; focused suite passes 20/20.

Stock monitoring is invoked after successful admin product stock edits, committed order placement, and committed manual adjustments using sellable stock (`stock - reservedStock`). Monitoring failures do not change successful write outcomes. Focused tests pass 15/15.

The VideoRegistry property test retains generated metadata while adding a unique suffix to each persisted `publicId`, respecting the schema's unique index. Focused suite passes 9/9.
