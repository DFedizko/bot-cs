import type { Locator } from "@playwright/test";

const TEXTS = ":is(h1, h2, h3, p, dd, dt, span, button)";

export const findCutTexts = (container: Locator) =>
    container.locator(TEXTS).evaluateAll((texts) => {
        const ROUNDING = 1;
        const isHiddenText = ({ clientWidth }: Element) => clientWidth <= ROUNDING;
        const isCut = (text: Element) => {
            const { overflowX, webkitLineClamp } = window.getComputedStyle(text);
            const isCutAside = overflowX !== "visible" && text.scrollWidth > text.clientWidth + ROUNDING;
            const isCutBelow = webkitLineClamp !== "none" && text.scrollHeight > text.clientHeight + ROUNDING;
            return isCutAside || isCutBelow;
        };
        return texts
            .filter((text) => !isHiddenText(text) && isCut(text))
            .map(({ tagName, textContent }) => `Cuts its text: ${tagName} ${textContent}`);
    });
