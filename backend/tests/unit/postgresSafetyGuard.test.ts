import { spawnSync } from 'child_process';
import path from 'path';

const guardPath = path.join(__dirname, '..', 'postgres-safety-guard.js');
const testSecret = 'never-print-this-test-secret';

function runGuard(postgresUrl: string) {
  return spawnSync(process.execPath, ['-e', `require(${JSON.stringify(guardPath)})`], {
    cwd: path.resolve(__dirname, '../..'),
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH || '',
      NODE_ENV: 'test',
      RUN_POSTGRES_INTEGRATION: 'true',
      ALLOW_POSTGRES_SCHEMA_TESTS: 'true',
      POSTGRES_URL: postgresUrl,
    },
  });
}

describe('PostgreSQL integration safety guard', () => {
  it('accepts a named disposable loopback database without logging credentials', () => {
    const result = runGuard(`postgresql://tester:${testSecret}@127.0.0.1:55432/vyaparasetu_test_phase3`);

    expect(result.status).toBe(0);
    expect(`${result.stdout}${result.stderr}`).not.toContain(testSecret);
  });

  it.each([
    ['remote authority', `postgresql://tester:${testSecret}@db.example.invalid:5432/vyaparasetu_test_phase3`],
    ['remote host override', `postgresql://tester:${testSecret}@127.0.0.1:5432/vyaparasetu_test_phase3?host=db.example.invalid`],
    ['remote hostaddr override', `postgresql://tester:${testSecret}@127.0.0.1:5432/vyaparasetu_test_phase3?hostaddr=203.0.113.8`],
    ['non-test database', `postgresql://tester:${testSecret}@127.0.0.1:5432/application`],
    ['invalid port', `postgresql://tester:${testSecret}@127.0.0.1:70000/vyaparasetu_test_phase3`],
  ])('rejects %s without logging connection credentials', (_case, url) => {
    const result = runGuard(url);

    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).not.toContain(testSecret);
  });
});
