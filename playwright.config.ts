import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const port = 3100;
const baseURL = "http://localhost:" + port;
if (process.argv.includes("--headed")) process.env.MMM_E2E_HEADED = "1";
const headed = process.env.MMM_E2E_HEADED === "1";
const mongoURI =
  "mongodb://127.0.0.1:27018/?directConnection=true&serverSelectionTimeoutMS=2500";
const database =
  process.env.MMM_E2E_DB ?? "mmm_e2e_" + randomUUID().replaceAll("-", "");
if (!/^mmm_e2e_[a-f0-9]{32}$/.test(database))
  throw new Error("Invalid test database name.");
process.env.MMM_E2E_DB = database;
process.env.MMM_E2E_MONGO_URI = mongoURI;

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: headed ? 360000 : 180000,
  expect: { timeout: 12000 },
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    baseURL,
    actionTimeout: 15000,
    navigationTimeout: 30000,
    browserName: "chromium",
    headless: !headed,
    channel:
      process.env.PLAYWRIGHT_CHANNEL === "chromium" ? undefined : "chrome",
    launchOptions: { slowMo: headed ? 1000 : 0 },
    screenshot: "only-on-failure",
    trace: headed ? "on" : "retain-on-failure",
    video: headed ? "on" : "off",
  },
  webServer: {
    command:
      "node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port " +
      port,
    url: baseURL + "/login",
    reuseExistingServer: false,
    timeout: 90000,
    env: {
      MMM_E2E_NEXT_DIR: ".next/e2e",
      MONGODB_URI: mongoURI,
      MONGODB_DB_NAME: database,
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: randomUUID() + randomUUID(),
      EMAIL_TRANSPORT: "mailpit",
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: "1025",
      RESEND_API_KEY: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
