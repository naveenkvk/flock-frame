import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/smoke",
  timeout: 30_000,
  use: { baseURL: "http://127.0.0.1:4173/flock-frame/", hasTouch: true },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --host 127.0.0.1",
    url: "http://127.0.0.1:4173/flock-frame/",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
