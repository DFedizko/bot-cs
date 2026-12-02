import { describe, expect, it } from "bun:test";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { mockWantedItemBuilder } from "./__builders__/mock-wanted-item.builder";

const WANTED_ITEMS_URL = `${TEST_BOT_API_URL}/accounts/6528461/wanted-items`;
const WANTED_NAME = "AWP | Asiimov (Factory New)";
const UNKNOWN_NAME = "AWP | Dragon Lore (Factory New)";
const KARAMBIT = "★ Karambit";
const ACCOUNT = {
    id: "6528461",
    name: "Empire main",
    balance: { total: 1248036, reserved: 17149, available: 1230887 },
};
const NO_CHANGES = {
    status: 422,
    body: { code: "EMPTY_WANTED_ITEM_CHANGES", message: "A wanted item edit needs a max for" },
};
const VALUE_ITEM = mockWantedItemBuilder({ name: KARAMBIT, maxFor: { type: "value", value: 19400 } });

const getJson = async (url: string) => {
    const response = await fetch(url);
    return (await response.json()) as Record<string, unknown>;
};

const postItem = (body: unknown) =>
    fetch(WANTED_ITEMS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

const firstMaxFor = async (currency: string) => {
    const { items } = (await getJson(`${WANTED_ITEMS_URL}?currency=${currency}`)) as {
        items: Array<{ maxFor: unknown }>;
    };
    return items[0]?.maxFor;
};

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
            expect(await patchItem(WANTED_NAME, {})).toEqual(NO_CHANGES);
        });

        it("Should refuse an edit that only sends a wear, as the bot no longer takes one", async () => {
            expect(await patchItem(WANTED_NAME, { criteria: [{ type: "IsWear", value: "Field-Tested" }] })).toEqual(
                NO_CHANGES,
            );
        });

        it("Should refuse a max value that isn't above zero", async () => {
            const { status, body } = await patchItem(WANTED_NAME, { maxFor: { type: "value", value: 0 } });

            expect({ status, body }).toEqual({
                status: 422,
                body: { code: "NON_POSITIVE_MAX_VALUE", message: 'The max value "0" must be above zero coin cents' },
            });
        });

        it("Should say when the account doesn't want the item", async () => {
            const { status } = await patchItem(UNKNOWN_NAME, { maxFor: { type: "value", value: 100 } });

            expect(status).toBe(404);
        });
    });

    describe("Currencies", () => {
        it("Should show the balances in the asked currency, naming it", async () => {
            mswServer.use(...mockBotApiMock({ accounts: [ACCOUNT] }));

            expect(await getJson(`${TEST_BOT_API_URL}/accounts?currency=USD`)).toEqual({
                items: [{ ...ACCOUNT, balance: { total: 766645, reserved: 10534, available: 756110 } }],
                currency: "USD",
            });
        });

        it("Should show coin cents and name no currency when none is asked", async () => {
            mswServer.use(...mockBotApiMock({ accounts: [ACCOUNT] }));

            expect(await getJson(`${TEST_BOT_API_URL}/accounts`)).toEqual({ items: [ACCOUNT] });
        });

        it.each([
            ["EUR", 701092],
            ["GBP", 587025],
        ])("Should convert coin cents to %s at the bot's fixed rates", async (currency, total) => {
            mswServer.use(...mockBotApiMock({ accounts: [ACCOUNT] }));

            const { items } = (await getJson(`${TEST_BOT_API_URL}/accounts?currency=${currency}`)) as {
                items: Array<typeof ACCOUNT>;
            };

            expect(items[0]?.balance.total).toBe(total);
        });

        it("Should show each fixed max value in the asked currency", async () => {
            mswServer.use(...mockBotApiMock({ wantedItems: { [ACCOUNT.id]: [VALUE_ITEM] } }));

            expect(await getJson(`${WANTED_ITEMS_URL}?currency=USD`)).toMatchObject({
                items: [{ maxFor: { type: "value", value: 11917 } }],
                currency: "USD",
            });
        });

        it("Should store a max value given in dollars as coin cents", async () => {
            mswServer.use(...mockBotApiMock({ wantedItems: { [ACCOUNT.id]: [] } }));

            await postItem({ name: KARAMBIT, maxFor: { type: "value", value: 1000, currency: "USD" } });

            expect(await firstMaxFor("COIN")).toEqual({ type: "value", value: 1628 });
        });

        it("Should store an edited max value given in dollars as coin cents", async () => {
            mswServer.use(...mockBotApiMock({ wantedItems: { [ACCOUNT.id]: [VALUE_ITEM] } }));

            await fetch(`${WANTED_ITEMS_URL}/${encodeURIComponent(KARAMBIT)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ maxFor: { type: "value", value: 1000, currency: "USD" } }),
            });

            expect(await firstMaxFor("COIN")).toEqual({ type: "value", value: 1628 });
        });
    });
});
