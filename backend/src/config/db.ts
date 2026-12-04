import pg from 'pg';

// Connection from DATABASE_URL (backend/.env) or the standard PG* env vars.
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
db.on('error', (err) => console.error('idle pg client error:', err.message)); // DB restart must not kill the API

export async function initDb() {
  await db.query(`CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL CHECK (name <> ''),
    description TEXT NOT NULL CHECK (description <> '')
  )`);
}
