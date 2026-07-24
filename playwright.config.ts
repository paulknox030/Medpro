import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./quality/e2e",
  outputDir: process.env.QA_OUTPUT_DIR || "test-results",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: process.env.QA_BASE_URL || "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: process.env.QA_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://127.0.0.1:3000/mailback",
        reuseExistingServer: true,
        timeout: 120_000,
        env: {
          ...process.env,
          DEMO_MODE: "true",
          ANALYTICS_ENABLED: "false",
          INTAKE_ENDPOINT: "",
        },
      },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
});
