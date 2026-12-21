import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(__dirname, ".env.e2e") });

const baseURL = process.env.BASE_URL || "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium-375", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 } } },
    { name: "chromium-390", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } },
    { name: "chromium-430", use: { ...devices["Desktop Chrome"], viewport: { width: 430, height: 932 } } },
    { name: "chromium-1008", use: { ...devices["Desktop Chrome"], viewport: { width: 1008, height: 900 } } },
    { name: "chromium-1456", use: { ...devices["Desktop Chrome"], viewport: { width: 1456, height: 900 } } },
    { name: "webkit-375", use: { ...devices["Desktop Safari"], viewport: { width: 375, height: 812 } } },
    { name: "webkit-430", use: { ...devices["Desktop Safari"], viewport: { width: 430, height: 932 } } },
  ],
});
