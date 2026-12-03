# VyaparSetu — Founder-Level Audit & Execution Plan

**Audit date:** 08 Aug 2026
**Auditor basis:** static code verification of the repo at HEAD (`721a8e2ee`). No runtime/browser tests were executed, so nothing here is certified as runtime-passing.
**Verdict:** the product is further along than it feels. The blocker is not features — it is **verification and consolidation**.

---

## 0. What I verified vs inferred

| Claim | Status |
|---|---|
| File/dir counts, git history, grep results | ✅ **Verified** |
| Route mounts, middleware wiring, dual code paths | ✅ **Verified** |
| Security control presence/absence | ✅ **Verified by grep + file read** |
| Whether tests currently pass | ❌ **Not verified** — needs a real run |
| Module completion percentages | ⚠️ **Inherited estimate** from `MODULE_SCORECARD.md`, not independently measured |

---

## 1. Product Overview (reconstructed from code)

| Field | Value |
|---|---|
| **Name** | VyaparSetu (repo `Dream`, git origin `cs-store`) |
| **Type** | India-focused e-commerce platform with own delivery fleet |
| **Platforms** | Web (React + Vite), Android/iOS (Expo RN), Admin (web) |
| **Stage** | Late beta / pre-launch. Not live. |
| **Monorepo** | npm workspaces: `backend`, `frontend`, `apps/*`, `packages/*`, `services/*` |
| **Backend** | Node + TypeScript + Express, domain-driven (`backend/src/domains/*`) |
| **Data** | MongoDB (Mongoose), Redis (cache/queues), Qdrant (vector/semantic search) |
| **Media** | Cloudinary |
| **Payments** | Razorpay |
| **Deploy** | Railway (backend), Vercel (web), EAS (mobile), nginx, Docker Compose |
| **Observability** | Sentry, custom `httpObservabilityMiddleware`, request IDs |
| **Scale of code** | 2,630 tracked files · 604 backend src · 254 frontend src · 336 test files |

**Differentiators actually present in code (not just docs):** voice-to-cart, semantic search via Qdrant, pincode-based serviceability + delivery fee, own delivery-partner execution flow with OTP handoff, A/B experiments, referrals.

---

## 2. THE HEADLINE FINDING: Documentation Theater

This is the most important thing in this audit.

| Metric | Count |
|---|---|
| Markdown files at repo root | **241** |
| Files named `*COMPLETE*.md` at root | **57** |
| Markdown files in `docs/` (the correct place) | **2** |

Fifty-seven documents declare something "COMPLETE." Meanwhile `CURRENT_STATUS.md` says Tier-1 launch readiness is **~64%** and 5 P0 issues are open. Both cannot be true.

**Why this is a real engineering risk, not a cosmetic one:**

1. **You cannot tell what is actually done.** `FINAL_FIX_SUMMARY.md`, `FINAL_PATCH_APPLIED.md`, `FINAL_PRODUCTION_AUDIT.md`, `FINAL_PRODUCTION_REVIEW.md`, `FINAL_PRODUCTION_VERIFICATION.md`, `FINAL_VERIFICATION_SUMMARY.md` — six "final" documents. There is no single source of truth.
2. **It manufactures false confidence.** `CRITICAL_SECURITY_GAPS.md` marks its own fix list with ✅ checkmarks next to items that **are not implemented in code** (verified below). A reader would reasonably conclude they were done.
3. **It is where your time went.** 241 status documents represent an enormous amount of writing that produced no shippable behavior.

**This pattern is the root cause of the "75% forever" feeling.** Writing a `*_COMPLETE.md` file feels like closing a task. It closes nothing.

---

## 3. Security: docs claim vs code reality

I checked each gap in `CRITICAL_SECURITY_GAPS.md` against the code.

| Gap claimed | Doc says | **Code reality** | Real severity |
|---|---|---|---|
| OTP brute force | "NO rate limiting" | ⚠️ **Partly wrong.** A global limiter exists (`createApp.ts:89`, `/api` → 300 req/15s = 20 req/s per IP). But `otpGenerationLimiter` / `otpVerificationLimiter` / `checkPhoneRateLimit` named in the doc **do not exist anywhere in the codebase**. `otpRoutes.ts` has **zero** route-level limiting, and there is **no per-phone attempt cap and no lockout**. | 🔴 **P0 (real)** |
| JWT revocation | "No blacklist" | ✅ **Confirmed missing.** No match for `blacklist:token`, `blacklistToken`, or `revokeAllSessions` in `backend/src`. Logout does not invalidate. | 🟠 **P1** |
| Webhook replay | "No idempotency" | ❌ **Doc is out of date.** `backend/src/middleware/idempotency.ts` exists; `PaymentIntent`/`RefundRequest` models carry idempotency fields. Signature verification exists in **three** places. | 🟡 **P2 — verify, don't rebuild** |
| Input validation | "No schema validation" | ⚠️ **Zod is used in 0 backend files.** But `sanitizeInput` runs globally (`createApp.ts:117`). So: sanitization yes, typed schema validation no. | 🟠 **P1** |
| Monitoring | "Sentry not configured" | ❌ **Doc is wrong.** Sentry is initialized and wired (`createApp.ts:82-83, 339`). | ✅ Closed |

### The one genuinely alarming route

`backend/src/domains/security/routes/otpRoutes.ts` — `POST /verification/generate`:

```ts
router.post("/verification/generate", (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    authenticateToken(req, res, (err) => {
      if (err) {
        generateVerificationOTP(req, res);   // ← auth failed
      } else {
        generateVerificationOTP(req, res);   // ← auth succeeded
      }
    });
  } else {
    generateVerificationOTP(req, res);       // ← no auth at all
  }
});
```

All three branches do the same thing. The `authenticateToken` call is decorative — it has zero effect on control flow. This is an **unauthenticated, un-rate-limited SMS-sending endpoint**. That is not just an account-takeover surface, it is a **direct billing attack**: an attacker can burn your SMS credits at 20 requests/second per IP.

Fix this one first. It is roughly 20 lines of work.

---

## 4. Architecture: three real consolidation debts

### 4.1 Dual payments implementation (already known, still open)
Two live payment code paths:
- `backend/src/domains/finance/` — `paymentController.ts`, `paymentRoutes.ts` (legacy)
- `backend/src/domains/payments/` — 13 controllers, adapters, reconciliation, refunds, recovery (new, far more complete)

`CURRENT_STATUS.md` has flagged this as blocker #2 and has been **waiting on your decision**. This audit's recommendation, stated plainly: **`domains/payments` is the canonical implementation.** It has the adapter pattern, reconciliation, refunds, stuck-payment scanner, and idempotent intents. `domains/finance` has one controller. Delete the legacy mount.

This is not really an architecture refactor — it is deleting a duplicate. The "don't refactor architecture" rule you set for yourself is what has kept this open, and it is costing you the entire payments critical path.

### 4.2 Three app-construction entry points
| File | Lines | Role |
|---|---|---|
| `backend/src/app.ts` | 23 | almost empty, 1 `app.use` |
| `backend/src/createApp.ts` | 344 | **the real one** — 17 middleware + `apiRouter` |
| `backend/src/index.ts` | 1,029 | server bootstrap + schedulers, no route mounts |

Three files, one job. `index.ts` at 1,029 lines is a god-file mixing bootstrap, scheduler init, and error handling.

### 4.3 Triple webhook signature verification
- `backend/src/middleware/razorpayWebhook.ts`
- `backend/src/middleware/security.ts:269`
- `backend/src/domains/payments/middleware/webhookAuth.ts` ← has tests, keep this one

Three HMAC implementations of the same security check. If they disagree, one of them is a vulnerability.

### 4.4 Broken workspace reference
`package.json:19` → `"mobile:delivery": "npm run start --workspace=@vyaparsetu/delivery-app"`

`apps/` contains **only** `customer-app`. The delivery app workspace does not exist, yet `MODULE_SCORECARD.md` scores "Delivery Execution" at 80% and multiple docs describe a delivery app. Either the delivery experience lives inside `customer-app` behind a role flag, or this script is dead. **This needs your answer** — it materially changes launch scope.

---

## 5. What is genuinely good (don't rewrite these)

Credit where due, because knowing what to *stop* touching matters:

- **Only 7 TODO/FIXME/HACK markers** across 858 source files. That is unusually disciplined.
- **336 test files** — real test infrastructure exists (Jest unit/integration/property, Playwright e2e, a custom `qa/` harness).
- **Domain-driven backend** with documented dependency rules (`ARCHITECTURE_OVERVIEW.md`) — genuinely good structure.
- **Payments domain** is sophisticated: gateway adapter, reconciliation, refund service, stuck-payment scanner.
- **No committed secrets.** Only `frontend/.env.example` is tracked.
- **Observability is wired**: Sentry, request IDs, HTTP metrics middleware.
- **Recent commits are high quality** — real fixes with evidence in the message (hooks-order crash, DOM nesting, dead footer routes). This is the right way to work.

---

## 6. Critical Risks, ranked

| # | Risk | Severity | Why |
|---|---|---|---|
| 1 | Unauthenticated + unthrottled OTP/SMS endpoint | 🔴 Critical | Billing attack + account takeover. Live the moment you launch. |
| 2 | Payments dual-path unresolved | 🔴 Critical | Blocks checkout, orders, earnings certification. Money correctness. |
| 3 | Nothing is runtime-verified | 🔴 Critical | 336 test files of unknown pass state. You do not know if the app works. |
| 4 | Documentation sprawl obscures true state | 🟠 High | You cannot make good decisions from 241 conflicting docs. |
| 5 | No JWT revocation | 🟠 High | Stolen token valid until expiry; logout is cosmetic. |
| 6 | No typed request validation (0 zod) | 🟠 High | Malformed input → 500s. |
| 7 | Delivery app existence unclear | 🟠 High | Unknown launch scope. |
| 8 | Triple webhook verification | 🟡 Medium | Divergence risk on a security boundary. |

---

## 7. Wasted-effort areas — stop these now

1. **Writing status/completion markdown.** Hard stop. One file, `CURRENT_STATUS.md`, updated in place.
2. **Voice AI, Recommendations, A/B, Referrals, Semantic Search polish.** All P3/DEFER in your own scorecard. They are impressive and they are not why you fail to launch.
3. **Re-auditing.** You have `FORENSIC_AUDIT_2026.md`, `TECHNICAL_AUDIT_2026.md`, `FINAL_COMPREHENSIVE_AUDIT.md`, `MASTER_AUDIT_RESPONSE_2026.md`, `WEB_APP_COMPLETE_AUDIT.md`, `AUDIT_COMPLETE.md`, and now this one. **This must be the last audit.** More analysis is now avoidance.
4. **The i18n document set** — 16 `I18N_*.md` files for one feature.

---

## 8. THE PLAN — 30 days to launch-ready

Rules for this plan: no new features, no new markdown status files, every day ends with a commit. Estimates assume you, working at your recent commit velocity.

### Week 0 — Day 0 (today, 2 hours): Stop the bleeding

| # | Task | Est |
|---|---|---|
| 0.1 | Create `docs/archive/`, `git mv` all 241 root `*.md` into it **except** `README.md`, `CURRENT_STATUS.md`, `MASTER_PRD.md`, `ARCHITECTURE_OVERVIEW.md`, `MODULE_SCORECARD.md`, `LAUNCH_BOARD.md`. One commit. | 45m |
| 0.2 | Add a rule to `.kiro/steering/`: "Never create `*_COMPLETE.md` / `*_SUMMARY.md` / `*_FINAL*.md`. Update `CURRENT_STATUS.md` in place." | 15m |
| 0.3 | Answer the two open questions in §10 below. | 15m |
| 0.4 | Delete `dump.rdb`, `ngrok.log`, `test-output.log`, `LOGIN_FIX.html` from tracking; add to `.gitignore`. | 30m |

**Deliverable:** repo root has ≤8 markdown files. This single change will make the project feel controllable again.

### Week 1 — Establish ground truth (the step you keep skipping)

| Day | Task | Deliverable |
|---|---|---|
| 1 | Boot the full stack locally (Mongo + Redis + backend + web). Fix whatever breaks. | App runs |
| 2 | Run `npm run test:backend`. Record the **real** pass/fail number in `CURRENT_STATUS.md`. Do not fix anything yet. | Honest baseline |
| 3 | Run `npm run test:frontend` (Playwright) + `npm run qa:full`. Record real numbers. | Honest baseline |
| 4 | Triage every failure into: (a) stale test, (b) real bug, (c) flake. Table in `CURRENT_STATUS.md`. | Triage table |
| 5 | Fix all category (a) stale tests. | Green-er suite |
| 6–7 | Fix category (b) real bugs found by tests, highest severity first. | Commits per fix |

**Gate:** you can state a true sentence: "X of Y tests pass." Until you can say that, every percentage in every document is fiction.

### Week 2 — Security P0s (the short, high-value week)

| Day | Task | Est |
|---|---|---|
| 8 | **Fix `otpRoutes.ts`.** Remove the fake auth branch. Add `express-rate-limit` per-route: generate 3/15min, verify 5/15min. | 2h |
| 8 | Add per-phone caps in Redis: max 5 OTP requests/hour, max 5 verify attempts per OTP, then 30-min lockout. | 3h |
| 9 | Consolidate webhook signature verification to `domains/payments/middleware/webhookAuth.ts`. Delete the other two. Run its tests. | 3h |
| 10 | JWT revocation: Redis token blacklist on logout + `session:revoked:{userId}` check in `authenticateToken`. | 4h |
| 11–12 | Add `zod` validation to the **20 highest-risk endpoints only** (auth, OTP, checkout, payment, address, order create). Not all endpoints. | 8h |
| 13–14 | Weekend: write integration tests that *prove* each fix above. Rate-limit test, replay test, revoked-token test. | 8h |

**Gate:** a test suite that fails if any of these regressions return.

### Week 3 — Payments consolidation (the decision you've been deferring)

| Day | Task |
|---|---|
| 15 | Map every route in `domains/finance/paymentRoutes.ts`. For each, find its `domains/payments` equivalent. Write the mapping in `CURRENT_STATUS.md`. |
| 16 | Port any behavior that exists **only** in `finance` into `domains/payments`. |
| 17 | Unmount `domains/finance` payment routes. Keep files on disk, mount removed. Run full suite. |
| 18 | Fix fallout. Verify checkout → payment → order → earnings end to end manually. |
| 19 | Delete `domains/finance` payment files. Commit. |
| 20–21 | Weekend: full manual walkthrough of the money path, including one real Razorpay test-mode payment, one refund, one webhook replay attempt. |

**Gate:** exactly one payment code path. Your #1 P0 closes.

### Week 4 — Certify and ship

| Day | Task |
|---|---|
| 22 | Resolve the delivery-app question (§10). Either fix the workspace script or cut it from launch scope. |
| 23 | Checkout certification: every branch (COD, prepaid, coupon, out-of-stock, address change, payment failure, retry). |
| 24 | Notifications decision: push works, or the UI is hidden behind a feature flag. No half state. |
| 25 | Load test: 500 concurrent users on browse → cart → checkout. Record p95. |
| 26 | Deploy to staging on Railway/Vercel. Run smoke tests against staging, not localhost. |
| 27 | Rollback rehearsal. Actually roll back, actually roll forward. |
| 28 | Fix everything staging surfaced. |
| 29–30 | Soft launch: 20 real users in one pincode. Watch Sentry live. |

**Gate:** real orders from real users in one postcode.

---

## 9. What "done" means (replaces every percentage in this repo)

Launch readiness is **not** a percentage. It is these ten booleans:

- [ ] Full test suite runs and I know the exact pass rate
- [ ] OTP endpoint is authenticated where required, rate-limited, and per-phone capped
- [ ] Exactly one payment code path exists
- [ ] One real test-mode payment completes end to end
- [ ] One real refund completes end to end
- [ ] Replayed webhook is provably rejected
- [ ] Logout provably invalidates the token
- [ ] Checkout tested across all branches including failure paths
- [ ] Staging deploy + verified rollback
- [ ] 20 real users placed real orders

Ten booleans. No estimates. No `*_COMPLETE.md`.

---

## 10. Two questions only you can answer

These block the plan. Everything else I can proceed on.

1. **Does a delivery-partner app exist?** `package.json` references `@vyaparsetu/delivery-app`; `apps/` contains only `customer-app`. Is delivery a role inside the customer app, a deleted workspace, or unbuilt? This changes launch scope significantly.

2. **Confirm `domains/payments` as canonical?** My recommendation is yes, delete `domains/finance`. I want your explicit go-ahead before I touch money code.

---

## 11. Business sections I could not audit from code

Code cannot tell me these. They are genuinely important and currently **undocumented anywhere in the repo** — which is itself a finding, given 241 markdown files exist:

- Monetization model, commission/pricing, unit economics, CAC, LTV
- Target persona and launch geography (code implies pincode-limited India)
- Competitive positioning vs Blinkit / Zepto / Instamart / Dunzo
- Go-to-market for first 100 and first 1,000 users
- Retention mechanics

**Honest observation:** a repo with 241 status documents and zero business-model documents suggests effort has gone into *feeling* productive on engineering rather than resolving the harder commercial questions. Worth sitting with.

---

## 12. The one-paragraph summary

You have built substantially more than you think — a domain-driven backend, real payments infrastructure with reconciliation and refunds, mobile and web clients, 336 test files, working observability, and genuinely differentiated features. What you do not have is **proof that any of it works**, because 241 markdown files have been substituting for a test run. The path to launch is not more building. It is: archive the docs, run the tests, fix the OTP endpoint, delete the duplicate payment path, and put it in front of twenty real users. That is roughly 30 days of the kind of work your last eight commits already demonstrate you can do.

---

*Single source of truth going forward: `CURRENT_STATUS.md`. This audit is archived reference. Do not generate another one.*
