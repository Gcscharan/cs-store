#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export NODE_ENV=test
export RUN_POSTGRES_INTEGRATION=false
export NODE_OPTIONS="--require=$PWD/tests/full-suite-network-guard.cjs"
unset POSTGRES_URL DATABASE_URL
exec npx jest --config jest.full-safe.config.js "$@"
