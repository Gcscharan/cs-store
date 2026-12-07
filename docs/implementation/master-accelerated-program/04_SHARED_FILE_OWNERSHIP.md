# Shared file ownership

| Shared surface | Sole owner | Other agents may |
|---|---|---|
| Backend HTTP contracts/routes/controllers | Functionality A agent for the owning group | Propose contract changes; do not edit owned files |
| Models/repositories/transactions | Functionality B agent for the owning group | Add tests through E agent; coordinate before schema changes |
| Web source/API adapters | Functionality C agent for the owning group | Use only that group's frontend files |
| Mobile source/API adapters | Functionality D agent for the owning group | Use only that group's app files |
| Test files and fixtures | Functionality E agent for the owning group | Production owners send required cases; preserve existing assertions |
| Shared identity middleware/auth fixture | Orchestrator until explicitly reassigned | No edits without coordination |
| Order model/state machine | Single designated order owner, coordinated across groups 08–10 | Other group owners submit changes for integration |
| PaymentIntent/ledger/refund transaction boundary | Single payment/refund owner, coordinated across groups 08/10/27 | No concurrent mutation |
| Mongo/PG test harness and root configs | Orchestrator | No changes without coordination |
| Architecture JSON/HTML and program reports | Orchestrator | Submit source evidence; do not regenerate or overwrite |

Assignments use file ownership as the isolation mechanism in this shared checkout; no worktrees have been created. Existing uncommitted user changes are preserved.
