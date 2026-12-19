import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const E2E_DB = path.join(".tmp", "e2e.db");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // The database is reset here, before the app opens it. (A global setup would
    // run after the server has started and would not affect the open connection.)
    command: `node e2e/reset-db.mjs && npm run build && node .next/standalone/server.js`,
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      DATABASE_PATH: E2E_DB,
      AI_PROVIDER: "demo",
      DEMO_MODE: "1",
      PORT: String(PORT),
      HOSTNAME: "127.0.0.1",
      SESSION_SECRET: "e2e-session-secret-not-for-production",
      NODE_ENV: "production",
    },
  },
});
