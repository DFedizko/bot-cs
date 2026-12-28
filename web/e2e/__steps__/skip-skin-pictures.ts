import type { Page } from "@playwright/test";

const SKIN_PICTURES = "https://community.akamai.steamstatic.com/**";

export const skipSkinPictures = (page: Page) => page.route(SKIN_PICTURES, (route) => route.abort());
