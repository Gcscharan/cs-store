import { IdentityRepository } from '../identityRepository';

type QueryResult = { rows?: any[]; rowCount?: number | null };

function makeDatabase(handler: (sql: string, values?: unknown[]) => QueryResult | Promise<QueryResult>) {
  return {
    release: jest.fn(),
    query: jest.fn((sql: string, values?: unknown[]) => Promise.resolve(handler(sql, values))),
  } as any;
}

describe('IdentityRepository with an isolated query fake', () => {
  const id = '64b000000000000000000001';

  it('returns the PostgreSQL identity id and role as the request identity', async () => {
    const database = makeDatabase((sql) => {
      if (sql.includes('FROM app_users')) {
        return { rows: [{ _id: id, name: 'Customer', phone: '9876543210', email: null, role: 'customer', status: 'active', isDeleted: false, deletedAt: null }] };
      }
      return { rows: [] };
    });

    const user = await new IdentityRepository(database).findById(id);

    expect(user).toMatchObject({ _id: id, role: 'customer', status: 'active' });
    expect(database.query.mock.calls[0][1]).toEqual([id]);
  });

  it('normalizes email lookup before querying the canonical identity store', async () => {
    const database = makeDatabase((sql) => {
      if (sql.includes('FROM app_users')) {
        return { rows: [{ _id: id, name: 'Admin', phone: '9876543210', email: 'admin@example.com', role: 'admin', status: 'active', isDeleted: false, deletedAt: null }] };
      }
      return { rows: [] };
    });

    const user = await new IdentityRepository(database).findByEmail('  ADMIN@Example.COM ');

    expect(user?._id).toBe(id);
    expect(user?.role).toBe('admin');
    expect(database.query.mock.calls[0][1]).toEqual(['admin@example.com']);
  });

  it('serializes OAuth ownership checks and does not duplicate an existing same-account link', async () => {
    const database = makeDatabase((sql) => {
      if (sql.includes('FROM app_users WHERE id=$1')) return { rows: [{ id }], rowCount: 1 };
      if (sql.includes('SELECT user_id FROM user_oauth_identities')) return { rows: [{ user_id: id }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    });

    await expect(new IdentityRepository(database).linkOAuth(id, 'google', 'google-subject')).resolves.toBeUndefined();

    expect(database.query).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock(hashtextextended($1,0))',
      ['google:google-subject'],
    );
    expect(database.query.mock.calls.some(([sql]: [string]) => sql.includes('INSERT INTO user_oauth_identities'))).toBe(false);
  });

  it('rejects linking an OAuth identity already owned by a different PostgreSQL account', async () => {
    const otherId = '64b000000000000000000002';
    const database = makeDatabase((sql) => {
      if (sql.includes('FROM app_users WHERE id=$1')) return { rows: [{ id }], rowCount: 1 };
      if (sql.includes('SELECT user_id FROM user_oauth_identities')) return { rows: [{ user_id: otherId }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    });

    await expect(new IdentityRepository(database).linkOAuth(id, 'google', 'google-subject'))
      .rejects.toThrow('OAuth identity belongs to another account');
    expect(database.query.mock.calls.some(([sql]: [string]) => sql.includes('INSERT INTO user_oauth_identities'))).toBe(false);
  });

  it('rejects ambiguous OAuth identities returned by the canonical store', async () => {
    const database = makeDatabase((sql) => sql.includes('SELECT DISTINCT user_id')
      ? { rows: [{ user_id: id }, { user_id: '64b000000000000000000002' }] }
      : { rows: [] });

    await expect(new IdentityRepository(database).findByOAuth('google', 'google-subject'))
      .rejects.toThrow('Ambiguous OAuth identity');
  });
});
