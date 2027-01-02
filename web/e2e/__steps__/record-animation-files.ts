import type { Page } from "@playwright/test";

const ANIMATION = /skins-animation.*\.webm$/;

export const recordAnimationFiles = (page: Page) => {
    const files: Array<string> = [];
    page.on("request", (request) => ANIMATION.test(request.url()) && files.push(request.url()));
    return files;
};
