# Architecture coverage matrix

The checked-in registry is `docs/platform-architecture/data/architecture.json` (63 nodes), rendered by `docs/platform-architecture/build_architecture.py` into `VYAPARASETU_MASTER_ARCHITECTURE.html`. The proposed 25 groups are a work taxonomy, not one-to-one registry nodes. The current first-pass mapping is provisional and each agent must update it with concrete source paths and status evidence.

| Group | Proposed scope | Initial registry mapping | Status |
|---|---|---|---|
| 06 Cart | Cart state, availability, reservations | CUSTOMER-CART-001, INVENTORY-RESERVE-001 | Implemented; integration checkpoint pending
| 07 Checkout | Address, quote, authoritative totals | CUSTOMER-ADDRESS-001, PRICING-DELIVERY-FEE-001, ORDER-CREATE-001 | Implemented; mobile address pass-through and integration checkpoint pending
| 08 Payments | Intent, verification, webhooks, COD | PAYMENT-INTENT-001, DELIVERY-COD-001, REFUND-001 | Implemented; payment persistence fixes and integration checkpoint pending
| 09 Orders | Creation, ownership, transitions, history | ORDER-CREATE-001, ORDER-STATE-001, ADMIN-ORDERS-001 | Implemented; idempotency replay fix under focused regression
| 10 Cancellation/refunds | Eligibility, refunds, stock restoration | ORDER-STATE-001, REFUND-001, INVENTORY-RESERVE-001 | Implemented; actor persistence and client verification pending
| 11 Assignment | Partner eligibility and assignment | ADMIN-ROUTE-ASSIGN-001, DELIVERY-ACCEPT-001 | Focused assignment tests 5/5; consolidated integration pending
| 12 Route optimization | Route preview, sequencing, ETA | ADMIN-ROUTE-PREVIEW-001, ADMIN-ROUTE-LEGACY-001 | Preview 1 pass, persistence 1/1; clients/build regression pending
| 13 Tracking | Location ingest, privacy, authorization | DELIVERY-LOCATION-001, DATA-REDIS-001 | Auth 3/3, Redis 3/3, mobile reconnect 2/2, coordinate 15/15; async polling/API and invalid late-seed repair pending
| 14 Delivery/OTP | Pickup, OTP, completion, COD | DELIVERY-OTP-001, DELIVERY-COD-001 | Concurrent lockout 2/2 and COD idempotency 2/2; mobile queue test and consolidated regression pending
| 15 Failed delivery/returns | Failure, return, restock/refund | DELIVERY-OTP-001, REFUND-001 | Ownership/history regression 3/3; no customer return workflow or policy exists
| 16 Admin operations | Dashboard and operational controls | ADMIN-ORDERS-001, FINANCE-METRICS-001 | Admin ops auth 6/6; settings false-success and web 403 logout fixed; consolidated checks pending
| 17 Customer management | Search, profile, status/privacy | IDENTITY-AUTH-001 | Address PG/Mongo parity mocks 5/5; admin user tests 6/6; retry-add limitation documented
| 18 Partner management | Partner onboarding, status, shifts | DELIVERY-ACCEPT-001 | Mongo/PG approval compensation implemented; QA and typecheck pending; duplicate profile legacy audit needed
| 19 Offers/promotions | Offers, coupon eligibility/limits | No dedicated node identified | Coupon boundary 20/20; quote cache 1/1; no use caps/rewards inferred
| 20 Notifications | Order/payment/delivery and preferences | ASYNC-OUTBOX-001, ASYNC-QUEUE-001 | Retry/push 56/56, lifecycle 25/25, mobile consent 5/5, web API 2/2; orchestrator event delivery idempotency remains open
| 21 Search/discovery | Query, facets, ranking | CATALOG-SEARCH-001, SEARCH-SEMANTIC-001 | Backend 19/19, mobile 7/7; web/mobile stale-result fixes; semantic runtime pending
| 22 Reviews | Reviews, rating aggregation/moderation | No dedicated node identified | API/security 54/54, mobile 6/6; web pagination done; consolidated checks pending
| 23 Wishlist | Saved products and synchronization | CUSTOMER-WISHLIST-001 (new source-backed node) | Backend 5/5, web 2/2; mobile implementation and parity pending
| 24 Support | Tickets, responses, resolution | SUPPORT-001 | Backend 8/8, mobile 15/15; web changes and consolidated checks pending; no attachments/SLA invented
| 25 Referrals/engagement | Existing referrals or scope disposition | No dedicated node identified | Code-only flow truthful; backend 3/3, QA 4/4; reward/attribution lifecycle unimplemented pending policy
| 26 Analytics | Business analytics and exports | FINANCE-METRICS-001 | In progress; UTC range helper 9/9, metrics aliases and streaming export implemented; QA/API regression pending
| 27 Finance | Ledger, refunds, COD reconciliation | FINANCE-METRICS-001, REFUND-001 | In progress; refund ID/COD filter tests 3/3, authenticated mobile CSV, append-only ledger QA underway
| 28 Media/storage | Uploads, ownership, cleanup | MEDIA-STORAGE-001, MEDIA-CLOUDINARY-PRODUCT-001 | In progress; deleted key/repository 4/4, controller reference guard and compensation tests pending
| 29 Monitoring/reliability | Health, queues, metrics, cleanup | ASYNC-OUTBOX-001, ASYNC-QUEUE-001, DATA-REDIS-001 | In progress; monitoring backend 3/3, recovery manager 8/8, QA 57/57, mobile stale-query fixes; consolidated checks pending
| 30 Platform/security | RBAC, audit, config, isolation | SECURITY-RATE-001, DATA-POSTGRES-001 | In progress; discovery/implementation starting

Coverage must reconcile every existing node, not only the rows above. Missing functionality nodes will be added to the registry only when source-backed and scoped. The proposed program includes five groups without dedicated existing nodes: failed delivery/returns (15), offers/promotions (19), reviews (22), wishlist (23), and referrals/engagement (25). These are queued for source inventory and disposition; no feature or money policy is presumed to be missing solely because there is no node.
