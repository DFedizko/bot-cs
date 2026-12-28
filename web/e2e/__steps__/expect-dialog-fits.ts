import { expect } from "@playwright/test";
import type { Locator } from "@playwright/test";
import { findCutTexts } from "./find-cut-texts";

const ROUNDING = 1;

export async function expectDialogFits(dialog: Locator) {
    await expect(dialog).toBeVisible();
    await expect(async () => {
        const fit = await dialog.evaluate((element) => {
            const { left, top, right, bottom } = element.getBoundingClientRect();
            return {
                outside: Math.max(-left, -top, right - window.innerWidth, bottom - window.innerHeight),
                sideways: element.scrollWidth - element.clientWidth,
            };
        });
        expect(fit.outside).toBeLessThanOrEqual(ROUNDING);
        expect(fit.sideways).toBeLessThanOrEqual(ROUNDING);
        expect(await findCutTexts(dialog)).toEqual([]);
    }).toPass();
}
