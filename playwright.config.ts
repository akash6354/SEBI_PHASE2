import { defineConfig, devices } from "@playwright/test";

/**
 * Key user flows (SPEC §15 M6). Needs Postgres + Piston running and a seeded database:
 *   docker compose up -d postgres piston && npm run db:migrate && npm run seed && npm run test:e2e
 * Runs against a production build so the service worker (offline test) is active.
 */
const PORT = Number(process.env.E2E_PORT ?? 3200);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/start`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
