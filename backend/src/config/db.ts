import pg from 'pg';

// Connection from DATABASE_URL (backend/.env). Without it, pg would silently fall back to localhost:5432
// (e.g. a local Postgres install, not the Docker one) and fail with a confusing error, so stop with a clear one.
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set: copy backend/.env.example to backend/.env (see README, step 2)');
}
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
db.on('error', (err) => console.error('idle pg client error:', err.message)); // DB restart must not kill the API

export async function initDb() {
  await db.query(`CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL CHECK (name <> ''),
    description TEXT NOT NULL CHECK (description <> '')
  )`);
}
