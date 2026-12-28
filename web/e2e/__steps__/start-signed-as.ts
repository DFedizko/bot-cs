import type { Page } from "@playwright/test";

const STORAGE_KEY = "mock-bot-api:sign-in";

export const startSignedAs = (page: Page, signIn: "signed-out" | "refused") =>
    page.addInitScript(
        ([key, value]) => {
            if (!window.sessionStorage.getItem(key)) window.sessionStorage.setItem(key, value);
        },
        [STORAGE_KEY, signIn] as const,
    );
