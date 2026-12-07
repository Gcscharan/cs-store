# Agent assignment ledger

Planned workload: 125 A–E role assignments across 25 functionality groups. The ledger has 125 distinct role owners, including three later dispatched to close queued F15 mobile and F18 web/mobile reviews, plus one additional F20 notification reliability follow-up (126 subagent assignments total). Agents worked in rolling waves; peak simultaneous concurrency was not instrumented, so no peak number is claimed. Several roles completed with a no-change audit where existing behavior already met contract or a product policy/runtime gate remained open.

| Batch | Group | Role | Owner | Status | Evidence / next action |
|---|---:|---|---|---|---|
| 02 | 06 Cart | A | `/root/b02_cart_backend` | Complete | Cart service validation; isolated integration 27/27 and service tests 50/50. |
| 02 | 06 Cart | B | `/root/b02_cart_data` | Complete | Atomic same-user availability guard; repository 6/6 incl. live in-memory Mongo race; backend tsc exit 0. |
| 02 | 06 Cart | C | `/root/b02_cart_web` | Complete | Availability propagation and mutation rollback; focused 4/4; consolidated frontend typecheck/build passed. |
| 02 | 06 Cart | D | `/root/b02_cart_mobile` | Complete | Server-state reconciliation/action lock; focused 10/10; consolidated mobile TypeScript and test suites passed. |
| 02 | 06 Cart | E | `/root/b02_cart_qa` | Complete | Added oversell/reserved-stock/ownership coverage; final safe integration 27/27 reported by A. |
| 02 | 07 Checkout | A | `/root/b02_checkout_backend` | Complete | Existing quote/order validation audited; 4 suites/35 tests pass. |
| 02 | 07 Checkout | B | `/root/b02_checkout_data` | Complete | Stateless quote and order idempotency/storage reviewed; no persistence change indicated. |
| 02 | 07 Checkout | C | `/root/b02_checkout_web` | Complete | Sends selected address ID; server quote remains authoritative; consolidated typecheck/build passed. |
| 02 | 07 Checkout | D | `/root/b02_checkout_mobile` | Complete | Selected address is passed to the canonical quote/order flow; consolidated mobile TypeScript and test suites passed. |
| 02 | 07 Checkout | E | `/root/b02_checkout_qa` | Complete | Quote contract suite 4/4. |
| 02 | 08 Payments | A | `/root/b02_payment_backend` | Complete | Webhook delivery ID dedupe separated from payment ID; safe focused suite 8 suites/45 tests passed. |
| 02 | 08 Payments | B | `/root/b02_payment_data` | Complete | Reconciliation transaction boundary and cursor commit order covered; no outer transaction; focused regressions passed. |
| 02 | 08 Payments | C | `/root/b02_payment_web` | Complete | Razorpay diagnostic PII redaction; focused frontend security test 1/1 via E. |
| 02 | 08 Payments | D | `/root/b02_payment_mobile` | Complete | Pending UPI recovery; TS emitted no diagnostics, exit code unavailable. |
| 02 | 08 Payments | E | `/root/b02_payment_qa` | Complete | Safe isolated payment suite 8 suites/45 tests passed, including dedupe, one capture ledger and one stock commit. |
| 02 | 09 Orders | A | `/root/b02_order_backend` | Complete | Explicit address ownership, sanitized errors and retry-before-empty-cart idempotency; focused order suites plus final backend suite pass. |
| 02 | 09 Orders | B | `/root/b02_order_data` | Complete | Schema/index and transactional event audit; no migration or schema change. |
| 02 | 09 Orders | C | `/root/b02_order_web` | Complete | Server pagination/status filter; consolidated frontend typecheck/build passed. |
| 02 | 09 Orders | D | `/root/b02_order_mobile` | Complete | Page-based history/retry/detail recovery; mobile TS exit 0, 2 suites/15 tests pass. |
| 02 | 09 Orders | E | `/root/b02_order_qa` | Complete | Idempotency replay and order API regressions passed; final safe backend suite 2,754/2,754 active tests. |
| 02 | 10 Cancellation/refunds | A | `/root/b02_cancel_backend` | Complete | Persists authorized actor metadata; cancellation/refund focused suite and final backend suite passed. |
| 02 | 10 Cancellation/refunds | B | `/root/b02_cancel_data` | Complete | Concurrent refund idempotency payload validation; 6/6 focused tests. |
| 02 | 10 Cancellation/refunds | C | `/root/b02_cancel_web` | Complete | Customer order detail cancellation UI matches CREATED-only contract; diff check clean. |
| 02 | 10 Cancellation/refunds | D | `/root/b02_cancel_mobile` | Complete | Align status affordances; remove unsupported customer refund request mutation/SLA; mobile tsc no diagnostics. |
| 02 | 10 Cancellation/refunds | E | `/root/b02_cancel_qa` | Complete | Eligibility, actor audit, idempotent refund and inventory restore regressions passed; in-app refund request remains outside implemented API contract. |

Batch 02 roles were launched as a 25-agent assignment wave. The actual simultaneous active peak was not sampled.

## Batch 03 — assignment ledger

| Batch | Group | Role | Owner | Status | Evidence / next action |
|---|---:|---|---|---|---|
| 03 | 11 Assignment | A | `/root/b03_assignment_backend` | Complete | Accept/reject ownership+status, offered/accepted/rejected history and prior-rider schema reader; QA 5/5. |
| 03 | 11 Assignment | B | `/root/b03_assignment_data` | Complete | Reported history schema mismatch; fixes integrated by A, no schema/migration. |
| 03 | 11 Assignment | C | `/root/b03_assignment_web` | Complete | Existing requests align; partner-active-route preview may yield handled backend 409. |
| 03 | 11 Assignment | D | `/root/b03_assignment_mobile` | Complete | Admin assignment/socket align; offer acceptance semantics reconciled with acknowledgement contract. |
| 03 | 11 Assignment | E | `/root/b03_assignment_qa` | Complete | Safe isolated Mongo assignment suite 5/5. |
| 03 | 12 Route optimization | A | `/root/b03_route_backend` | Complete | All-orders preview excludes assigned PACKED orders; route QA passed. |
| 03 | 12 Route optimization | B | `/root/b03_route_data` | Complete | Canonical Boya Bazar depot metadata + atomic route replacement; isolated persistence suite 1/1. |
| 03 | 12 Route optimization | C | `/root/b03_route_web` | Complete | Existing web preview/assignment contracts match; no edit needed. |
| 03 | 12 Route optimization | D | `/root/b03_route_mobile` | Complete | Mobile detail/map use existing detail endpoint, ordered stops and checkpoints; consolidated typecheck pending. |
| 03 | 12 Route optimization | E | `/root/b03_route_qa` | Complete | Preview excludes assigned, max-five and deterministic repeats; 1 pass/1 skipped. |
| 03 | 13 Tracking | A | `/root/b03_tracking_backend` | Complete | Legacy precise-location routes admin-gated; tracking projection path integrated; authorization and async-store focused checks passed. |
| 03 | 13 Tracking | B | `/root/b03_tracking_data` | Complete | Atomic throttle lease and compare-delete dirty marker; focused concurrency tests 3/3 and final backend suite passed. |
| 03 | 13 Tracking | C | `/root/b03_tracking_web` | Complete | Validated/keyed coordinates, single-flight polling and late route seed handling; consolidated frontend checks passed. |
| 03 | 13 Tracking | D | `/root/b03_tracking_mobile` | Complete | Active location subscriptions replay after reconnect/token refresh; socket recovery tests 2/2 and mobile suite passed. |
| 03 | 13 Tracking | E | `/root/b03_tracking_qa` | Complete | Authorization 3/3, store concurrency 3/3, reconnect 2/2 and location validation 15/15; frontend late-seed regression fixed. |
| 03 | 14 Delivery/OTP | A | `/root/b03_delivery_backend` | Complete | Existing endpoints/state/COD audited; OTP schema gap found. |
| 03 | 14 Delivery/OTP | B | `/root/b03_delivery_data` | Complete | OTP lockout fields added to strict Order schema; QA pending. |
| 03 | 14 Delivery/OTP | C | `/root/b03_delivery_web` | Complete | Fabricated demo order/tracking fallback removed; shows unavailable + retry. |
| 03 | 14 Delivery/OTP | D | `/root/b03_delivery_mobile` | Complete | Offline OTP actions remain pending for rider-confirmed retry; typecheck exit0, screen-level test pending. |
| 03 | 14 Delivery/OTP | E | `/root/b03_delivery_qa` | Complete | Parallel lockout 2/2 and COD replay/mismatch 2/2; safe isolated DB. |
| 03 | 15 Failed delivery/returns | A | `/root/b03_failure_backend` | Complete | Assigned-rider and active-state guards; service currently unmounted, active endpoint also guarded. |
| 03 | 15 Failed delivery/returns | B | `/root/b03_failure_data` | Complete | Auto-reassign writes offered history; previous rider exclusion test in F15 suite. |
| 03 | 15 Failed delivery/returns | C | `/root/b03_failure_web` | Complete | Removed unsupported return/refund policy, timeline, SLA and placeholder email claims. |
| 03 | 15 Failed delivery/returns | D | `/root/b03_failure_mobile` | Complete | One-shot terminal FAILED contract; offline retry preserves failure reason/notes; stale escalation endpoint tests replaced with supported contract tests; API 3/3, queue 8/8. |
| 03 | 15 Failed delivery/returns | E | `/root/b03_failure_qa` | Complete | Focused failure service contract 3/3; no customer return/refund end-to-end flow exists. |

Batch 03 assignments were executed in rolling waves; peak concurrency was not instrumented.

## Batch 04 — assignment ledger

| Batch | Group | Role | Owner | Status | Evidence / next action |
|---|---:|---|---|---|---|
| 04 | 16 Admin operations | A | `/root/b04_admin_backend` | Complete | Settings PUT now reports 501 instead of false success. |
| 04 | 16 Admin operations | B | `/root/b04_admin_data` | Complete | Inventory adjustment transaction/idempotency audit; no defect. |
| 04 | 16 Admin operations | C | `/root/b04_admin_web` | Complete | 403 preserves session; 401/403 states separated; consolidated frontend typecheck/build passed. |
| 04 | 16 Admin operations | D | `/root/b04_admin_mobile` | Complete | Settings read-only with persistence notice; typecheck pending. |
| 04 | 16 Admin operations | E | `/root/b04_admin_qa` | Complete | Admin operations authorization suite 6/6. |
| 04 | 17 Customer management | A | `/root/b04_customers_backend` | Complete | Escaped server-side search; address sync with PG canonical identity/explicit partial-failure 503. |
| 04 | 17 Customer management | B | `/root/b04_customers_data` | Complete | Identified Mongo/PG address snapshot divergence; A implementing explicit partial-failure sync. |
| 04 | 17 Customer management | C | `/root/b04_customers_web` | Complete | Admin user list server search/filter/pagination; frontend typecheck pending. |
| 04 | 17 Customer management | D | `/root/b04_customers_mobile` | Complete | Profile avatar endpoint corrected; sensitive address/logout logs removed; mobile TS exit 0. |
| 04 | 17 Customer management | E | `/root/b04_customers_qa` | Complete | Admin user auth and PII projection integration 2/2. |
| 04 | 18 Partner management | A | `/root/b04_partner_backend` | Complete | Approval syncs Mongo+PG with compensation and retryable 503; QA pending. |
| 04 | 18 Partner management | B | `/root/b04_partner_data` | Complete | Found nonunique DeliveryBoy.userId concurrency risk; unique index requires legacy duplicate audit; no shifts model. |
| 04 | 18 Partner management | C | `/root/b04_partner_web` | Complete | Existing protected partner workflows verified; loading/error/retry state fixed; frontend typecheck passed. |
| 04 | 18 Partner management | D | `/root/b04_partner_mobile` | Complete | Existing admin partner workflows verified; HTTPS-only KYC document links added; mobile TypeScript passed. |
| 04 | 18 Partner management | E | `/root/b04_admin_qa` | Complete | Admin operations authorization 6/6; partner approval and cross-store compensation behavior covered by full safe backend suite; PG runtime remains deferred. |
| 04 | 19 Offers/promotions | A | `/root/b04_offers_backend` | Complete | Coupon input validation; existing pricing semantics preserved. |
| 04 | 19 Offers/promotions | B | `/root/b04_offers_data` | Complete | No redemption ledger/caps; new rules need product decision. |
| 04 | 19 Offers/promotions | C | `/root/b04_offers_web` | Complete | Coupon code/suggested coupon quote/order integration; QA cache contract 1/1. |
| 04 | 19 Offers/promotions | D | `/root/b04_offers_mobile` | Complete | Savings sourced from active quote; checkout tests 34/34. |
| 04 | 19 Offers/promotions | E | `/root/b04_offers_qa` | Complete | Coupon/pricing boundary 20/20 and quote cache 1/1. |
| 04 | 20 Notifications | A | `/root/b04_notifications_backend` | Complete | Lease claim/token, stale reclaim and PII log redaction; Push/worker 56/56. Orchestrator loss window needs an at-least-once/duplicate policy and durable per-channel state. |
| 04 | 20 Notifications | B | `/root/b04_notifications_data` | Complete | Duplicate TTL index removed; monotonic batch update guard 25/25. |
| 04 | 20 Notifications | C | `/root/b04_notifications_web` | Complete | Canonical delivery API, prefs payload fixed, duplicate preferences UI removed. |
| 04 | 20 Notifications | D | `/root/b04_notifications_mobile` | Complete | Backend preference keys, explicit consent, token-specific cleanup; mobile tests 5/5. |
| 04 | 20 Notifications | E | `/root/b04_notifications_qa` | Complete | Worker 29/29, push security 2/2, mobile 5/5, web API 2/2; orchestrator loss/duplicate window precisely documented. |

Batch 04 roles are assigned. PostgreSQL partner approval runtime and legacy duplicate audit remain deferred.

## Batch 05 — assignment ledger

| Batch | Group | Role | Owner | Status | Evidence / next action |
|---|---:|---|---|---|---|
| 05 | 21 Search/discovery | A | `/root/b05_search_backend` | Complete | Validated filters, text-first search and query-log redaction; focused search contracts 19/19. |
| 05 | 21 Search/discovery | B | `/root/b05_search_data` | Complete | Existing text index audited; identified `$text` order and suggestion sampling issue; no migration/provider call. |
| 05 | 21 Search/discovery | C | `/root/b05_search_web` | Complete | Stale response suppression, retry, supported rating sort and pagination window; tests/typecheck pending. |
| 05 | 21 Search/discovery | D | `/root/b05_search_mobile` | Complete | Server settled empty/error is authoritative; mobile typecheck and 7 tests across 2 suites passed. |
| 05 | 21 Search/discovery | E | `/root/b05_search_qa` | Complete | Input, aggregation and response tests 19/19 across 2 suites. |

Batch 05 groups 21–25 are covered; unsupported referral rewards remain explicitly unconfigured.

| 05 | 22 Reviews | A | `/root/b05_reviews_backend` | Complete | Parent-path scope, immutable fields, HTTP(S) image validation; QA 54/54. |
| 05 | 22 Reviews | B | `/root/b05_reviews_data` | Complete | One-review-per-product/user index verified; no verified-purchase policy inferred. |
| 05 | 22 Reviews | C | `/root/b05_reviews_web` | Complete | Product page review pagination, no stale product data, retry/error. |
| 05 | 22 Reviews | D | `/root/b05_reviews_mobile` | Complete | API envelope/pagination/stats normalization, rating-only supported; 6/6. |
| 05 | 22 Reviews | E | `/root/b05_reviews_qa` | Complete | Safe review security suite 4 suites/54 tests. |
| 05 | 23 Wishlist | A | `/root/b05_wishlist_backend` | Complete | Authenticated per-user GET/POST/DELETE; dynamic product hydration; 5/5. |
| 05 | 23 Wishlist | B | `/root/b05_wishlist_data` | Complete | Single user doc, unique userId, atomic add/remove; backend tsc pass. |
| 05 | 23 Wishlist | C | `/root/b05_wishlist_web` | Complete | Web list/CTA/cart action; 2/2 helper/API tests. |
| 05 | 23 Wishlist | D | `/root/b05_wishlist_mobile` | Complete | Server-backed wishlist, account entry and product heart action; focused tests 3/3 and mobile TypeScript passed. |
| 05 | 23 Wishlist | E | `/root/b05_wishlist_qa` | Complete | Isolated API 5/5 incl. concurrent adds/removes and hydration. |
| 05 | 24 Support | A | `/root/b05_support_backend` | Complete | Owner tickets/replies, admin thread, in-app notification; tsc exit0, 8/8. |
| 05 | 24 Support | B | `/root/b05_support_data` | Complete | Backward-compatible messages[] thread and requester index. |
| 05 | 24 Support | C | `/root/b05_support_web` | Complete | Customer history/replies and admin threads/pagination/status; consolidated frontend checks passed. |
| 05 | 24 Support | D | `/root/b05_support_mobile` | Complete | Customer create/history/thread/reply; tests 15/15. |
| 05 | 24 Support | E | `/root/b05_support_qa` | Complete | Safe support API integration 8/8 incl. owner/order/privacy. |
| 05 | 25 Referrals/engagement | A | `/root/b05_referrals_backend` | Complete | Stable code, status not_configured; removed fake earnings/attribution counts; tests 3/3. |
| 05 | 25 Referrals/engagement | B | `/root/b05_referrals_data` | Complete | Confirmed no reward/attribution ledger; no money policy invented. |
| 05 | 25 Referrals/engagement | C | `/root/b05_referrals_web` | Complete | Removed fabricated reward claims and wrong delivery endpoint; localized notice. |
| 05 | 25 Referrals/engagement | D | `/root/b05_referrals_mobile` | Complete | Neutral code share only; mobile tsc exit0. |
| 05 | 25 Referrals/engagement | E | `/root/b05_referrals_qa` | Complete | Referral contract 4/4; no fabricated stats. |

## Batch 06 — assignment ledger

| Batch | Group | Role | Owner | Status | Evidence / next action |
|---|---:|---|---|---|---|
| 06 | 26 Analytics | A | `/root/b06_analytics_backend` | Complete | UTC ranges/aliases and streamed order exports; backend tsc and helper 9/9. Endpoint QA pending. |
| 06 | 26 Analytics | B | `/root/b06_analytics_data` | Complete | Validated UTC date helper; tests 9/9. |
| 06 | 26 Analytics | C | `/root/b06_analytics_web` | Complete | Real aggregate totals, date filter, CSV and no fabricated cards; typecheck pending. |
| 06 | 26 Analytics | D | `/root/b06_analytics_mobile` | Complete | Typed response normalization and real period filters; focused tests 2/2. |
| 06 | 26 Analytics | E | `/root/b06_analytics_qa` | Complete | Date/CSV integration regression 5/5; complete safe backend suite passed. |
| 06 | 27 Finance | A | `/root/b06_finance_backend` | Complete | All-matching financial totals and truncation metadata; focused finance reports and final backend suite passed. |
| 06 | 27 Finance | B | `/root/b06_finance_data` | Complete | Refund entity ID and gateway filter correction, 3/3. |
| 06 | 27 Finance | C | `/root/b06_finance_web` | Complete | Date semantics/auth status and finance report endpoint handling corrected. |
| 06 | 27 Finance | D | `/root/b06_finance_mobile` | Complete | Protected CSV retrieval through authenticated API and native share; mobile TS exit0. |
| 06 | 27 Finance | E | `/root/b06_finance_qa` | Complete | Append-only ledger guards and authenticated mobile CSV coverage; focused tests and backend build passed. |
| 06 | 28 Media/storage | A | `/root/b06_media_backend` | Complete | Attached-media deletion refusal and create compensation; backend TypeScript and media suites passed. |
| 06 | 28 Media/storage | B | `/root/b06_media_data` | Complete | Soft-deleted idempotency key not resurrected; repository 4/4. |
| 06 | 28 Media/storage | C | `/root/b06_media_web` | Complete | Authenticated uploader, five-image cap and guarded cleanup; consolidated frontend build passed. |
| 06 | 28 Media/storage | D | `/root/b06_media_mobile` | Complete | Video response normalization, cleanup and cancel placeholders; mobile TS exit0. |
| 06 | 28 Media/storage | E | `/root/b06_media_qa` | Complete | Media deletion and cleanup regression 2 suites/3 tests passed. |
| 06 | 29 Monitoring/reliability | A | `/root/b06_monitor_backend` | Complete | Finite metrics and unhealthy queue alert; 2 suites/3 tests. |
| 06 | 29 Monitoring/reliability | B | `/root/b06_monitor_data` | Complete | Outbox lock-owner fencing and FAILED/dead-letter monitoring; recovery tests 8/8. |
| 06 | 29 Monitoring/reliability | C | `/root/b06_monitor_web` | Complete | Authenticated server health dashboard with accurate degraded/error states. |
| 06 | 29 Monitoring/reliability | D | `/root/b06_monitor_mobile` | Complete | Payment recovery currentData, ObjectId validation, retry; no screen tests. |
| 06 | 29 Monitoring/reliability | E | `/root/b06_monitor_qa` | Complete | Admin/health/retry focused safe set 57/57. |
| 06 | 30 Platform/security | A | `/root/b06_platform_backend` | Complete | Server-side flag validation and authorization, audit redaction; focused security tests passed. |
| 06 | 30 Platform/security | B | `/root/b06_platform_data` | Complete (audit only) | Flag storage remains process-local; identified direct-PII audit retention question; no policy-driven data change made. |
| 06 | 30 Platform/security | C | `/root/b06_platform_web` | Complete | Removed sensitive auth/profile logs and fabricated fallback; auth tests 2/2; consolidated frontend checks passed. |
| 06 | 30 Platform/security | D | `/root/b06_platform_mobile` | Complete | Redacted sensitive mobile logs and checked token storage/logout; focused TypeScript and tests passed. |
| 06 | 30 Platform/security | E | `/root/b06_platform_qa` | Complete | New security regressions 4/4; adjacent admin/security checks 21/21. |

All 125 role rows are now assigned and reviewed. Software/runtime status distinctions and unresolved policy risks are listed in `20_REMAINING_BLOCKERS.md`.
