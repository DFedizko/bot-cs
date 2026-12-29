import { describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { listTradeRecordsFailureMock } from "@/features/trades/__mocks__/list-trade-records-failure.mock";
import { bodyRows, renderTrades, rowWith, TRADES_PATH } from "./__builders__/render-trades";

const PAGE_SIZE = 20;
const ASIIMOV = "AWP | Asiimov (Field-Tested)";
const REDLINE = "StatTrak™ AK-47 | Redline (Field-Tested)";
const NAME_TAG = "Name Tag";
const SIZED_IMAGE = /\/\d+fx\d+f$/;
const DASH = "—";

describe("TradesPage", () => {
    it("Should show the first page of the account's trades as table rows", async () => {
        await renderTrades();

        expect(bodyRows()).toHaveLength(PAGE_SIZE);
    });

    it("Should show a credited trade's status, skin, float, origin, % off, amounts, returns, cycle time and dates", async () => {
        await renderTrades();

        expect(rowWith(ASIIMOV)).toHaveTextContent(
            /Credited.*AWP \| Asiimov \(Field-Tested\).*Covert.*0\.266.*Bot.*-3\.16%.*92\.00.*105\.00.*\+13\.00.*\+14\.13%.*9d 4h.*\+1\.48%.*Dec 1, 2026.*Dec 6, 2026/,
        );
    });

    it("Should show a purchase above the reference price and a losing trade's profit and returns with their signs", async () => {
        await renderTrades();

        expect(rowWith(REDLINE)).toHaveTextContent(/Manual.*\+2\.15%.*31\.00.*29\.50.*-1\.50.*-4\.84%.*12d.*-0\.41%/);
    });

    it("Should show the skin's picture from Steam", async () => {
        await renderTrades();

        const picture = within(rowWith(ASIIMOV) as HTMLElement).getByRole("presentation");

        expect(picture).toHaveAttribute("src", expect.stringMatching(SIZED_IMAGE));
    });

    it("Should show a dash for every value the bot doesn't know yet", async () => {
        await renderTrades("?origin=unknown");

        const cells = within(rowWith(NAME_TAG) as HTMLElement).getAllByRole("cell");

        expect(cells.filter((cell) => cell.textContent === DASH)).toHaveLength(10);
    });

    it("Should say there are no trades yet when the account has none", async () => {
        mswServer.use(...mockBotApiMock({ tradeRecords: [] }));

        renderApp(TRADES_PATH);

        expect(await screen.findByRole("heading", { name: "No trades yet" })).toBeInTheDocument();
    });

    it("Should say no trade matches when the filters leave none", async () => {
        await renderTrades();
        const user = userEvent.setup();

        await user.type(screen.getByRole("searchbox", { name: "Search skins" }), "Dragon Lore");

        expect(await screen.findByText("No trades match these filters.")).toBeInTheDocument();
    });

    it("Should keep the filters in place when a search that matched nothing is cleared", async () => {
        await renderTrades();
        const user = userEvent.setup();
        await user.type(screen.getByRole("searchbox", { name: "Search skins" }), "Dragon Lore");
        await screen.findByText("No trades match these filters.");

        await user.clear(screen.getByRole("searchbox", { name: "Search skins" }));

        await waitFor(() => expect(bodyRows()).toHaveLength(PAGE_SIZE));
        expect(screen.getByRole("searchbox", { name: "Search skins" })).toHaveFocus();
    });

    it("Should show an error with a way to try again when the bot doesn't answer", async () => {
        mswServer.use(listTradeRecordsFailureMock());

        renderApp(TRADES_PATH);

        expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load your trades");
        expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    });

    it("Should load the trades again when asked to try again", async () => {
        const user = userEvent.setup();
        mswServer.use(listTradeRecordsFailureMock());
        renderApp(TRADES_PATH);
        await screen.findByRole("alert");
        mswServer.resetHandlers(...mockBotApiMock());

        await user.click(screen.getByRole("button", { name: "Try again" }));

        expect(await screen.findAllByRole("cell")).not.toHaveLength(0);
    });

    it("Should mark Trades as the current page in the sidebar", async () => {
        await renderTrades();

        expect(screen.getByRole("link", { name: "Trades" })).toHaveAttribute("aria-current", "page");
    });
});
