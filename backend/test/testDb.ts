import pg from 'pg';

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL
  ?? 'postgres://postgres:postgres@localhost:55432/challenge_test';

// Creates the test database if it doesn't exist yet (the API creates its tables on startup).
export async function ensureTestDb(connectionString = TEST_DATABASE_URL) {
  const url = new URL(connectionString);
  const name = url.pathname.slice(1);
  if (!/^\w+$/.test(name)) throw new Error(`unexpected test database name: ${name}`);

  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!rowCount) await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }
}

// `npm run db:test` (used by the e2e setup)
if (import.meta.main) await ensureTestDb();
