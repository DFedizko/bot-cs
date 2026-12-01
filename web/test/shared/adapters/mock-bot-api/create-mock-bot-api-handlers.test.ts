import { describe, expect, it } from "bun:test";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";

const WANTED_ITEMS_URL = `${TEST_BOT_API_URL}/accounts/6528461/wanted-items`;
const WANTED_NAME = "AWP | Asiimov (Factory New)";
const UNKNOWN_NAME = "AWP | Dragon Lore (Factory New)";

const patchItem = async (name: string, body: unknown) => {
    mswServer.use(...mockBotApiMock());
    const response = await fetch(`${WANTED_ITEMS_URL}/${encodeURIComponent(name)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as unknown };
};

describe("createMockBotApiHandlers", () => {
    describe("Editing a wanted item", () => {
        it("Should refuse an edit without changes", async () => {
            expect(await patchItem(WANTED_NAME, {})).toEqual({
                status: 422,
                body: { code: "EMPTY_WANTED_ITEM_CHANGES", message: "A wanted item edit needs a max for or criteria" },
            });
        });

        it("Should refuse a max value that isn't above zero", async () => {
            const { status, body } = await patchItem(WANTED_NAME, { maxFor: { type: "value", value: 0 } });

            expect({ status, body }).toEqual({
                status: 422,
                body: { code: "NON_POSITIVE_MAX_VALUE", message: 'The max value "0" must be above zero coin cents' },
            });
        });

        it("Should say when the account doesn't want the item", async () => {
            const { status } = await patchItem(UNKNOWN_NAME, { criteria: [] });

            expect(status).toBe(404);
        });
    });
});
