import { ensureTestDb } from './testDb.ts';

// Integration tests: make sure the test database and its tables exist.
export default async function setup() {
  await ensureTestDb(process.env.DATABASE_URL);
  const { db, initDb } = await import('../src/config/db.ts');
  await initDb();
  await db.end();
}
