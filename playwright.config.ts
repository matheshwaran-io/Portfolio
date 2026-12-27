import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:3200";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: url },
  // The tests read the production build, because that is what visitors get.
  webServer: { command: "npm run build && npm start -- -p 3200", url, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  projects: [
    { name: "desktop", testIgnore: /phone/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", testMatch: /phone/, use: devices["Pixel 7"] },
  ],
});
