// This config's integration tests create and drop a disposable PostgreSQL
// schema. Refuse to run them against remote, production-like, or unnamed DBs.
if (process.env.RUN_POSTGRES_INTEGRATION === 'true') {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('PostgreSQL integration tests require NODE_ENV=test.');
  }
  if (process.env.ALLOW_POSTGRES_SCHEMA_TESTS !== 'true') {
    throw new Error('Set ALLOW_POSTGRES_SCHEMA_TESTS=true only for a disposable test database.');
  }
  if (!process.env.POSTGRES_URL) {
    throw new Error('POSTGRES_URL must point to a dedicated disposable test database.');
  }

  let url;
  try {
    url = new URL(process.env.POSTGRES_URL);
  } catch {
    throw new Error('POSTGRES_URL must be a valid PostgreSQL URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('PostgreSQL integration tests require a postgres:// URL.');
  }

  const loopbackHosts = new Set(['localhost', '127.0.0.1', '::1']);
  const connectionHosts = [url.hostname.replace(/^\[|\]$/g, '')];
  // libpq accepts connection parameters in the URL query string too. Reject
  // remote host overrides even when the authority itself says localhost.
  for (const key of ['host', 'hostaddr']) {
    const override = url.searchParams.get(key);
    if (override) connectionHosts.push(...override.split(',').map((host) => host.trim().replace(/^\[|\]$/g, '')));
  }
  if (connectionHosts.some((host) => !loopbackHosts.has(host))) {
    throw new Error('PostgreSQL integration tests are restricted to loopback hosts.');
  }

  const urlPort = url.port ? Number(url.port) : 5432;
  const queryPort = url.searchParams.get('port');
  const ports = [urlPort, ...(queryPort ? queryPort.split(',').map(Number) : [])];
  if (ports.some((port) => !Number.isInteger(port) || port < 1 || port > 65535)) {
    throw new Error('PostgreSQL integration tests require a valid port.');
  }

  const databaseNames = [decodeURIComponent(url.pathname.replace(/^\//, ''))];
  const queryDatabase = url.searchParams.get('dbname') || url.searchParams.get('database');
  if (queryDatabase) databaseNames.push(...queryDatabase.split(','));
  if (databaseNames.some((name) => !/^vyaparasetu_test(?:_[a-z0-9]+)?$/i.test(name))) {
    throw new Error('PostgreSQL integration tests require a database named vyaparasetu_test or vyaparasetu_test_<suffix>.');
  }
}
