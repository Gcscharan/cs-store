# Database fixture corrections

These are test fixture corrections based on current Mongoose schema contracts. No production database or PostgreSQL service was used.

| File | Baseline failure | Evidence and correction | Verification |
|---|---|---|---|
| `backend/src/domains/invoice/__tests__/invoice.test.ts` | All 16 tests failed in `beforeEach` because `User.phone` is required and the fixture omitted it. | `backend/src/models/User.ts` declares `phone` as required and validates it as a ten digit Indian mobile number. Added a valid isolated test phone (`9876543210`). No assertion changed. | Invoice suite: 16/16 passed. |
| `backend/src/domains/operations/services/__tests__/adminAssignment.test.ts` | All 6 tests failed while creating the order fixture: payment method `RAZORPAY` was outside the schema enum; item `price` and address `label`/`addressLine` were missing. | `backend/src/models/Order.ts` requires item `price`, address label/addressLine, `totalAmount`, and payment method `upi`, `cod`, or `razorpay`. Updated the fixture to match that schema, including explicit `totalAmount`. Assignment assertions unchanged. | Admin assignment suite: 6/6 passed. |
| `backend/tests/unit/financeHealthService.test.ts` | The duplicate legacy ledger diagnostic failed with `E11000` because the test dropped only the `dedupeKey_1` index; a second current unique partial index on `(paymentIntentId,eventType)` also prevented inserting duplicate CAPTURE rows. | The test intentionally checks detection of pre-existing/corrupt legacy duplicates, so its isolated test database now drops both relevant unique indexes before raw duplicate insertion. It makes no production or shared database changes; test teardown drops the isolated database. Diagnostic assertions unchanged. | Finance health suite: 6/6 passed. |
| `backend/tests/unit/notification/notificationHealthService.test.ts` | History aggregation returned an empty result because the test mocked the retired Mongo snapshot model while the current service reads PostgreSQL snapshots. | The service imports `readHealthSnapshots(since)` from `src/postgres/notificationHealthSnapshots.ts`; replaced the Mongo model mock with a mock of that repository function. Aggregation expectations remain intact. No PostgreSQL server was contacted. | Notification health suite: 17/17 passed. |
| `backend/tests/integration/stockMonitoring.test.ts` | Three product update requests returned 404 because the suite created its admin in `beforeAll`; shared `tests/setup-globals.ts` clears Mongo collections and the isolated identity fixture map before each test. | Moved admin fixture creation to suite `beforeEach`, after shared cleanup. The route requests now pass. The low-stock notification assertion remains failing (0 created vs 1 expected), because no production caller of `stockMonitorService.evaluateStockLevel` was found; this is an application behavior gap, not a fixture change. | Focused suite: 3/4 passed; one remaining product behavior failure retained. |

Combined targeted command:

```sh
cd backend && npx jest --runInBand --runTestsByPath \
  src/domains/invoice/__tests__/invoice.test.ts \
  src/domains/operations/services/__tests__/adminAssignment.test.ts \
  tests/unit/financeHealthService.test.ts --silent
```

Results: the original three DB fixture suites passed **28/28**; the notification health suite passed **17/17**; stock monitoring integration passed **3/4** with one application behavior failure retained. `git diff --check` passed for the changed files.
