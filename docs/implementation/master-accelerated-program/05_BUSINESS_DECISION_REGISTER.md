# Business decision register

Preserve Phase 5 approved warehouse, 200 km Google road-distance only serviceability, quote fail-closed behavior, ₹2,000 qualifying subtotal, and fee schedule.

| Decision | Evidence inspected | Current handling | Owner input required? |
|---|---|---|---|
| Cancellation eligibility/refund window | To be traced in existing state machines and tests | Preserve implemented contract; do not invent a window | Only if sources conflict |
| Discount stacking/coupon limits | To be traced from current server validation | Preserve supported policy | Only if unresolved and material |
| Referral rewards/loyalty | Prompt explicitly prohibits inventing monetary incentives | Implement only repository-approved features; otherwise mark outside scope | Yes only if approved feature requires amounts |
| Support SLA | Prompt prohibits inventing commitments | No SLA claims without source | No unless policy is required to implement |
| Location retention/privacy | Inspect existing deletion/retention controls | Preserve and document; do not expand sensitive retention | If contradiction affects data collection |
| Supplier/brand/category management | Check admin routes/models and approved scope | Build only existing/explicitly required flows | If new business entity/policy required |
