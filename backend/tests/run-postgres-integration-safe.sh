#!/usr/bin/env bash
set -euo pipefail

# Do not load .env files here. The operator must inject an explicitly dedicated
# disposable loopback PostgreSQL URL into this process environment.
if [[ -z "${POSTGRES_URL:-}" ]]; then
  echo "POSTGRES_URL is not set. Inject the dedicated loopback vyaparasetu_test database URL, then retry." >&2
  exit 2
fi

export NODE_ENV=test
export RUN_POSTGRES_INTEGRATION=true
export ALLOW_POSTGRES_SCHEMA_TESTS=true

# The jest setup guard validates protocol, authority and query overrides before
# any test module can create a pool or run its own random-schema migrations.
exec npx jest --config jest.postgres.config.js --runInBand --detectOpenHandles
