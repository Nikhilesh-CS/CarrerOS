import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://127.0.0.1:5173", trace: "retain-on-failure" },
  webServer: { command: "npm --workspace @careeros/desktop run web", url: "http://127.0.0.1:5173", reuseExistingServer: true, timeout: 30000 }
});
