import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

if (process.env.NODE_ENV === "production") {
  throw new Error("E2E tests cannot run with NODE_ENV=production");
}

if (!process.env.TEST_DATABASE_URL) {
  throw new Error("Set TEST_DATABASE_URL to a dedicated PostgreSQL test database before running E2E tests");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3101", ...devices["Desktop Chrome"] },
  webServer: {
    command: "node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3101",
    env: { E2E_TESTING: "true", NEXT_DIST_DIR: ".next-e2e", DATABASE_URL: process.env.TEST_DATABASE_URL },
    url: "http://127.0.0.1:3101",
    reuseExistingServer: false,
    timeout: 120_000
  }
});
