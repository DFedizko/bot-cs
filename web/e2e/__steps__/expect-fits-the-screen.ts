import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const findMisfits = (page: Page) =>
    page.evaluate(() => {
        const ROUNDING = 1;
        const MIN_TARGET = 24;
        const MIN_FIELD_TEXT = 16;
        const CONTROLS = "main :is(button, a, input, [role=combobox], [role=switch], h1, h2, h3, dd, p, nav)";
        const TEXTS = "main :is(h1, h2, h3, p, dd, dt, span, button)";
        const OWN_SCROLL = "[data-slot=table-container]";
        const describe = (problem: string) => (element: Element) =>
            `${problem}: ${element.tagName} ${element.getAttribute("aria-label") ?? element.textContent}`.slice(0, 80);
        const isShown = (element: Element) => element.getBoundingClientRect().width > ROUNDING;
        const isOutside = (element: Element) => {
            const { left, right } = element.getBoundingClientRect();
            return left < -ROUNDING || right > window.innerWidth + ROUNDING;
        };
        const isCutText = (element: Element) =>
            element.clientWidth > ROUNDING &&
            window.getComputedStyle(element).overflowX !== "visible" &&
            element.scrollWidth > element.clientWidth + ROUNDING;
        const isTooSmall = (element: Element) => {
            const target = window.getComputedStyle(element, "::after");
            const { width, height } = element.getBoundingClientRect();
            const sizes = [
                [width, target.width],
                [height, target.height],
            ] as const;
            return sizes.some(([size, area]) => Math.max(size, parseFloat(area) || 0) < MIN_TARGET);
        };
        const isZoomingField = (element: Element) =>
            element.matches("input") && parseFloat(window.getComputedStyle(element).fontSize) < MIN_FIELD_TEXT;
        const shown = [...document.querySelectorAll(CONTROLS)].filter(isShown);
        const outsideTables = shown.filter((element) => !element.closest(OWN_SCROLL));
        const targets = shown.filter((element) => element.matches("button, a, [role=combobox], [role=switch]"));
        const sideways = [document.documentElement, ...document.querySelectorAll("main, main section")].filter(
            (element) => element.scrollWidth > element.clientWidth + ROUNDING,
        );
        const texts = [...document.querySelectorAll(TEXTS)].filter(isShown);
        return [
            ...sideways.map(describe("Scrolls sideways")),
            ...outsideTables.filter(isOutside).map(describe("Outside the screen")),
            ...texts.filter(isCutText).map(describe("Cuts its text")),
            ...targets.filter(isTooSmall).map(describe("Too small to touch")),
            ...shown.filter(isZoomingField).map(describe("Zooms in when focused")),
        ];
    });

export const expectFitsTheScreen = (page: Page) => expect.poll(() => findMisfits(page)).toEqual([]);
