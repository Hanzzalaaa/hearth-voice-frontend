import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:31837",
    permissions: ["microphone"],
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--use-fake-device-for-media-stream",
        "--autoplay-policy=no-user-gesture-required",
      ],
    },
  },
  webServer: {
    reuseExistingServer: process.env.TEST_DEV_SERVER === "1",
    command: "npm run start -- -H 127.0.0.1 -p 31837",
    url: "http://127.0.0.1:31837",
    timeout: 30000,
  },
});
