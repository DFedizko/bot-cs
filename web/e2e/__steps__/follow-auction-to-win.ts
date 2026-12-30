import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { runUntilShown } from "./run-until-shown";

const SKIN = { name: "AK-47 | Redline" };

export async function followAuctionToWin(page: Page) {
    const card = page.getByRole("article", SKIN);
    await runUntilShown(card.getByText("Match found"));
    await runUntilShown(card.getByText("Leading"));
    await expect(card.getByText("174.60")).toBeVisible();
    await runUntilShown(card.getByText("Outbid", { exact: true }).or(card.getByText("Counter bid", { exact: true })));
    await runUntilShown(card.getByText("182.70"));
    await runUntilShown(card.getByText("Won", { exact: true }));
    await expect(page.getByRole("status")).toHaveText("Won StatTrak™ AK-47 | Redline for 182.70");
    const receiving = page.getByRole("list", { name: "Receiving and selling" });
    await runUntilShown(receiving.getByRole("article", SKIN).getByText("Waiting"));
}
