import { expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

const STEP_MS = 250;

export const runUntilShown = (target: Locator) =>
    expect(async () => {
        await target.page().clock.runFor(STEP_MS);
        expect(await target.isVisible()).toBe(true);
    }).toPass({ intervals: [0] });
