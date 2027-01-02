import type { Page } from "@playwright/test";
import { runUntilShown } from "./run-until-shown";

const QUIET_PATH = "/accounts/9000004/auctions";
const START = "2026-12-29T14:30:00Z";

export async function openQuietAuctions(page: Page) {
    await page.clock.install({ time: START });
    await page.goto(QUIET_PATH);
    const panel = page.getByRole("article", { name: "Nothing to bid on right now" });
    await runUntilShown(panel);
    return panel;
}
