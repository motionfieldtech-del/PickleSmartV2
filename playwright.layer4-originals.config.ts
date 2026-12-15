import { defineConfig, devices } from "@playwright/test";
import { diagnosticsOutputDir } from "./scripts/playwright-diagnostics-guard";

export default defineConfig({
  testDir: "./e2e",
  testMatch: ["mvp-safe-repeat.spec.ts", "phase-2b-7-lifecycle.spec.ts"],
  outputDir: diagnosticsOutputDir,
  preserveOutput: "always",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8090",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command:
      "env -u EXPO_TOKEN -u EAS_TOKEN -u EXPO_ACCESS_TOKEN APP_VARIANT=staging EXPO_OFFLINE=1 pnpm exec expo start --web --localhost --port 8090",
    url: "http://127.0.0.1:8090",
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium-layer4-originals",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
