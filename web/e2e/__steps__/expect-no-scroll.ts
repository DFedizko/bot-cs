import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const overflowOf = (page: Page) =>
    page.evaluate(
        () =>
            [document.documentElement, ...document.querySelectorAll("main, main *")].some(
                (element) =>
                    element.scrollHeight > element.clientHeight &&
                    ["auto", "scroll"].includes(getComputedStyle(element).overflowY),
            ) || document.documentElement.scrollHeight > window.innerHeight,
    );

export async function expectNoScroll(page: Page) {
    expect(await overflowOf(page)).toBe(false);
}
