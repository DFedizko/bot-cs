import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { COMPUTER_WIDTH, PHONE_WIDTH, setScreenWidth } from "@/__builders__/set-screen-width";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { TRADES_PATH } from "./__builders__/render-trades";

const PAGE_SIZE = 20;
const TRADES_LIST = { name: "Trades" };
const ASIIMOV = "AWP | Asiimov (Field-Tested)";
const NAME_TAG = "Name Tag";
const DASH = "—";
const UNKNOWN_VALUES = 10;
const CREDITED_TRADE = [
    ["Cost", "92.00"],
    ["Sale", "105.00"],
    ["Profit", "+13.00"],
    ["Return", "+14.13%"],
    ["Bought", "Dec 1, 2026"],
    ["Sold", "Dec 6, 2026"],
    ["% off", "-3.16%"],
    ["Float", "0.266"],
    ["Daily return", "+1.48%"],
    ["Cycle time", "9d 4h"],
    ["Origin", "Bot"],
];

const renderCards = async (search = "") => {
    mswServer.use(...mockBotApiMock());
    const rendered = renderApp(`${TRADES_PATH}${search}`);
    await screen.findAllByRole("article");
    return rendered;
};

const cards = () => within(screen.getByRole("list", TRADES_LIST)).getAllByRole("article");

const creditedCard = () =>
    screen.getAllByRole("article", { name: ASIIMOV }).find((card) => card.textContent.includes("Credited"));

const valuesOf = (card: HTMLElement) =>
    within(card)
        .getAllByRole("term")
        .map((term) => [term.textContent, term.nextElementSibling?.textContent.trim()]);

describe("TradesPage on a phone", () => {
    beforeEach(() => setScreenWidth(PHONE_WIDTH));

    afterEach(() => setScreenWidth(COMPUTER_WIDTH));

    it("Should show each trade as a card instead of a table row", async () => {
        await renderCards();

        expect(cards()).toHaveLength(PAGE_SIZE);
        expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    it("Should show on the card everything the table has", async () => {
        await renderCards();

        const card = creditedCard() as HTMLElement;

        expect(card).toHaveTextContent(/AWP \| Asiimov \(Field-Tested\).*Covert.*Credited/);
        expect(valuesOf(card)).toEqual(CREDITED_TRADE);
    });

    it("Should show a dash for every value the bot doesn't know yet", async () => {
        await renderCards("?origin=unknown");

        const values = valuesOf(screen.getByRole("article", { name: NAME_TAG }));

        expect(values.filter(([, value]) => value === DASH)).toHaveLength(UNKNOWN_VALUES);
    });

    it("Should sort by return, the highest first, from the sort menu", async () => {
        const user = userEvent.setup();
        const { router } = await renderCards();
        await user.click(screen.getByRole("button", { name: /^Sort:/ }));

        await user.click(await screen.findByRole("menuitemradio", { name: "Return" }));

        await waitFor(() => expect(router.state.location.search).toEqual({ sort: "return" }));
        expect(screen.getByRole("button", { name: /^Sort:/ })).toHaveTextContent("Return");
    });

    it("Should turn the order around from the order button", async () => {
        const user = userEvent.setup();
        const { router } = await renderCards();

        await user.click(screen.getByRole("button", { name: "Order: descending" }));

        expect(await screen.findByRole("button", { name: "Order: ascending" })).toBeInTheDocument();
        expect(router.state.location.search).toEqual({ order: "asc" });
    });
});
