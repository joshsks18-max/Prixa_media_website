import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests. Run against a production build:
 *   npm run build && npm run test:e2e
 * CRM tests also need the local Supabase-compatible stack (scripts/local-stack/start.sh) and
 * E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD. They are skipped otherwise.
 * Set PLAYWRIGHT_CHROMIUM_PATH to use a system Chrome instead of Playwright's downloaded browser.
 */
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3100",
    trace: "off",
    launchOptions: { executablePath },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions: { executablePath } }, testMatch: /public\.spec\.ts/ },
  ],
  webServer: {
    command: "npx next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 60_000,
    env: { PRIXA_DISABLE_PROVIDERS: "true" },
  },
});
