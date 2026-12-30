import { afterEach, describe, expect, it } from "bun:test";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { COMPUTER_WIDTH, PHONE_WIDTH, setScreenWidth } from "@/__builders__/set-screen-width";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { createMockTradeRecord } from "@/shared/adapters/mock-bot-api/create-mock-trade-record";
import type { MockTradeRecord } from "@/shared/adapters/mock-bot-api/mock-trade-record";
import { TRADES_PATH } from "./__builders__/render-trades";

const NAME = "★ Karambit | Marble Fade (Factory New)";
const FIRE_AND_ICE = "Fire & Ice 2nd Max";
const OPINION = /collectors' opinion/;

const renderTrade = async (seed: Pick<MockTradeRecord, "patternNumber" | "rarePatterns">) => {
    const record = createMockTradeRecord({
        id: "019ae0f4-0008-7000-8000-000000000008",
        marketHashName: NAME,
        ...seed,
    });
    mswServer.use(...mockBotApiMock({ tradeRecords: [record] }));
    renderApp(TRADES_PATH);
    await screen.findByText(NAME);
};

describe("TradesPage rare patterns", () => {
    afterEach(() => setScreenWidth(COMPUTER_WIDTH));

    it("Should name the rare pattern beside the skin", async () => {
        await renderTrade({ patternNumber: 16, rarePatterns: [FIRE_AND_ICE] });

        const row = screen.getByRole("row", { name: new RegExp(FIRE_AND_ICE) });

        expect(row).toHaveTextContent(NAME);
    });

    it("Should name both patterns of an item that has two, the best first", async () => {
        await renderTrade({ patternNumber: 44, rarePatterns: ["Ski Mask + D Combos", "Right Hand D"] });

        const label = screen.getByRole("button", { name: /Ski Mask/ });

        expect(label).toHaveTextContent(/Ski Mask \+ D Combos.*Right Hand D/);
    });

    it("Should say in the details which seed it is and that the ranking is an opinion", async () => {
        const user = userEvent.setup();
        await renderTrade({ patternNumber: 16, rarePatterns: [FIRE_AND_ICE] });

        await user.click(screen.getByRole("button", { name: new RegExp(FIRE_AND_ICE) }));

        const details = await screen.findByRole("dialog");
        expect(details).toHaveTextContent("Pattern 16");
        expect(details).toHaveTextContent(OPINION);
    });

    it("Should name the pattern on the phone's card too", async () => {
        setScreenWidth(PHONE_WIDTH);
        await renderTrade({ patternNumber: 16, rarePatterns: [FIRE_AND_ICE] });

        const card = screen.getByRole("article", { name: NAME });

        expect(within(card).getByRole("button", { name: new RegExp(FIRE_AND_ICE) })).toBeInTheDocument();
    });

    it.each([null, 500])("Should show nothing about patterns for the seed %p without one", async (patternNumber) => {
        await renderTrade({ patternNumber, rarePatterns: [] });

        const row = screen.getByRole("row", { name: new RegExp("Karambit") });

        expect(within(row).queryByRole("button")).not.toBeInTheDocument();
        expect(row).not.toHaveTextContent(/pattern|rare/i);
    });
});
