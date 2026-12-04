import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './test/testDb.ts';

// Tests use their own database, so dev data in `challenge` is never touched.
// Set here (not only in test.env) so globalSetup, which runs in this process, sees it too.
process.env.DATABASE_URL = TEST_DATABASE_URL;

export default defineConfig({
  test: {
    projects: [
      // Unit: model mocked, no database needed.
      { test: { name: 'unit', include: ['src/**/*.test.ts'], exclude: ['src/**/*.int.test.ts'] } },
      // Integration: real Postgres (run `docker compose up -d` first).
      { test: { name: 'int', include: ['src/**/*.int.test.ts'], globalSetup: ['./test/globalSetup.ts'] } },
    ],
  },
});
