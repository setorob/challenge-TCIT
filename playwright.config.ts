import { defineConfig, devices } from '@playwright/test';

// E2E runs its own API (port 3101, `challenge_test` database) and Vite (port 5174),
// so it never clashes with the dev servers or touches dev data. Needs `docker compose up -d`.
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL
  ?? 'postgres://postgres:postgres@localhost:55432/challenge_test';

export default defineConfig({
  testDir: 'e2e',
  workers: 1, // all tests share one database
  use: { baseURL: 'http://localhost:5174', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run db:test && npm start',
      cwd: 'backend',
      url: 'http://localhost:3101/api/docs.json',
      env: { PORT: '3101', DATABASE_URL: TEST_DATABASE_URL },
    },
    {
      command: 'npm run dev -- --port 5174 --strictPort',
      cwd: 'frontend',
      url: 'http://localhost:5174',
      env: { API_URL: 'http://localhost:3101', VITE_FAKE_DELAY_MS: '0' }, // no fake latency in e2e
    },
  ],
});
