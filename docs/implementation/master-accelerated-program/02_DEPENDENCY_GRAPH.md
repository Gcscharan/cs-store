# Dependency graph

```mermaid
flowchart LR
  C[06 Cart] --> K[07 Checkout]
  K --> P[08 Payments]
  K --> O[09 Orders]
  P --> O
  O --> X[10 Cancellation and refunds]
  O --> A[11 Delivery assignment]
  A --> R[12 Route optimization]
  A --> T[13 Live tracking]
  T --> D[14 Delivery completion and OTP]
  D --> F[15 Failed deliveries and returns]
  O --> N[20 Notifications]
  P --> N
  D --> N
  O --> I[26 Analytics]
  P --> L[27 Finance/reconciliation]
  X --> L
  C --> S[21 Search/discovery]
  O --> U[24 Support]
  S --> W[23 Wishlist]
  A --> M[18 Delivery partner management]
  N --> Z[29 Reliability]
  L --> Z
  Z --> G[30 Platform security/admin]
```

This is a sequencing hypothesis. Agents must verify real code dependencies and existing APIs before changing status. Payment and Order models, inventory reservations, authentication middleware, shared API clients, and test setup are designated shared components; owners are recorded in `04_SHARED_FILE_OWNERSHIP.md`.

Batch 02 implementation has exposed concrete cross-group dependencies: selected checkout address must be forwarded through each client to order creation; payment recovery and reconciliation must preserve the existing payment state machine; order idempotency replay must precede empty-cart validation after a successful cart-clearing commit; cancellation clients must match backend status eligibility. These are being handled by the owning group agents before the batch gate.
