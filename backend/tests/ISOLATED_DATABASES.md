# Backend test databases

## Default Jest configuration

The default backend Jest config is safe for ordinary test runs. Each test file starts a one-node MongoDB replica set in memory and gets a random database named `vyaparasetu_test_<32 hex characters>`. This supports transaction tests and keeps suites isolated. `tests/helpers/isolatedMongoReplSet.ts` exports `getIsolatedMongoContext()` and `assertIsolatedMongoConnection()` for integration tests that need to verify the active database.

The harness ignores any Mongo URI from `.env.test` or the parent shell, sets deny-by-default URIs before tests load, and permits only the exact ephemeral loopback URI issued by its MongoMemoryReplSet. It wraps both Mongoose `connect` and `createConnection` to reject every other URI. The setup clears collections only after verifying the connected host, ephemeral port, and unique database prefix. Teardown drops only that owned in-memory database and stops the replica set. The default Jest config runs serially to bound process usage.

The node-redis and ioredis packages are mocked by `tests/setup.ts`; `REDIS_URL` is set to a loopback port that cannot be a normal Redis service. The default setup removes `POSTGRES_URL` and `DATABASE_URL` and points ambient PG variables at an unused loopback port. Tests requiring PostgreSQL must use the guarded opt-in configuration below.

## PostgreSQL integration configuration

`jest.postgres.config.js` loads `tests/postgres-safety-guard.js`. A PostgreSQL schema test runs only when all of these are true:

- `NODE_ENV=test`
- `RUN_POSTGRES_INTEGRATION=true`
- `ALLOW_POSTGRES_SCHEMA_TESTS=true`
- `POSTGRES_URL` points to `localhost`, `127.0.0.1`, or `::1`
- The database name is exactly `vyaparasetu_test` or `vyaparasetu_test_<suffix>`
- The URL protocol is `postgres://` or `postgresql://`, and any `host`, `hostaddr`, port, or database query override also validates as loopback and test-named

The selected identity suite creates a unique migration schema inside that dedicated disposable database and drops only that schema after cleanup. It does not drop the database. The runner `tests/run-postgres-integration-safe.sh` never loads `.env` files and refuses to start unless the operator injects `POSTGRES_URL`; the Jest setup guard validates it before test modules load. Never point this config at a developer or production database. The repository does not provision PostgreSQL automatically; create/use a disposable test database before opting in.

Current verification deliberately does not start a PostgreSQL runtime. The PostgreSQL repository source is still type-checked in the test configuration; `PostgresOtpRepository` converts its compared buffers to `Uint8Array` for Node's `timingSafeEqual` type compatibility. Runtime integration behavior remains unverified until a dedicated disposable database is explicitly opted in.
