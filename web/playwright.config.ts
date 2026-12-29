import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 5174;
const APP_URL = `http://localhost:${APP_PORT}`;
const IS_CI = Boolean(process.env.CI);
const SMALL_SCREEN_TESTS = "**/small-screens/*.e2e.ts";
const PHONE_TESTS = "**/phone/*.e2e.ts";
const TABLET_TESTS = "**/tablet/*.e2e.ts";
const TOUCH = { ...devices["Desktop Chrome"], isMobile: true, hasTouch: true };
const PHONE = { ...TOUCH, viewport: { width: 360, height: 740 } };
const TABLET = { ...TOUCH, viewport: { width: 768, height: 1024 } };

export default defineConfig({
    testDir: "./e2e",
    testMatch: "**/*.e2e.ts",
    fullyParallel: true,
    forbidOnly: IS_CI,
    retries: IS_CI ? 2 : 0,
    reporter: "list",
    use: {
        baseURL: APP_URL,
        trace: "on-first-retry",
    },
    projects: [
        {
            name: "chromium",
            testIgnore: [SMALL_SCREEN_TESTS, PHONE_TESTS, TABLET_TESTS],
            use: { ...devices["Desktop Chrome"] },
        },
        { name: "phone", testMatch: [SMALL_SCREEN_TESTS, PHONE_TESTS], use: PHONE },
        { name: "tablet", testMatch: [SMALL_SCREEN_TESTS, TABLET_TESTS], use: TABLET },
    ],
    webServer: {
        command: `bun run api:types && vite dev --mode mocks --port ${APP_PORT} --strictPort`,
        url: APP_URL,
        reuseExistingServer: !IS_CI,
    },
});
