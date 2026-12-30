import type { Page } from "@playwright/test";
import { runUntilShown } from "./run-until-shown";

const AUCTIONS_PATH = "/accounts/9000003/auctions";
const START = "2026-12-29T14:30:00Z";

export async function openLiveAuctions(page: Page) {
    await page.clock.install({ time: START });
    await page.goto(AUCTIONS_PATH);
    await runUntilShown(page.getByRole("article", { name: "★ Karambit | Doppler" }));
}
