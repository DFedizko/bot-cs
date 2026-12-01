import type { Page } from "@playwright/test";

const MOCK_BOT_API_URL = "http://localhost:3000";

export async function removeThroughBotApi(page: Page, accountId: string, itemName: string) {
    const url = `${MOCK_BOT_API_URL}/accounts/${accountId}/wanted-items/${encodeURIComponent(itemName)}`;
    await page.evaluate((target) => fetch(target, { method: "DELETE" }), url);
}
