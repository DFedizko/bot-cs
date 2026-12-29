import { afterEach, describe, expect, it } from "bun:test";
import type { QueryClient } from "@tanstack/react-query";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { COMPUTER_WIDTH, PHONE_WIDTH, setScreenWidth } from "@/__builders__/set-screen-width";
import { createFakeClock, FAKE_CLOCK_NOW } from "@/__fakes__/create-fake-clock";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { listTradeRecordsFailureMock } from "@/features/trades/__mocks__/list-trade-records-failure.mock";
import { createMockTradeRecord } from "@/shared/adapters/mock-bot-api/create-mock-trade-record";
import type { MockTradeRecord } from "@/shared/adapters/mock-bot-api/mock-trade-record";
import { TRADES_PATH } from "./__builders__/render-trades";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NAME = "AWP | Asiimov (Field-Tested)";
const LIST_PATH = "/trade-records";
const FIRST_LOAD = 1;
const ALL_CHECKS = 3;
const LAST = -1;

const endsIn = (ms: number) => new Date(FAKE_CLOCK_NOW + ms).toISOString();
const lockedTrade = (tradeLockEndsAt: string | null): MockTradeRecord =>
    createMockTradeRecord({
        id: "019ae0f4-0007-7000-8000-000000000007",
        marketHashName: NAME,
        status: "trade_locked",
        tradeLockEndsAt,
    });
const botAnswers = (record: MockTradeRecord) => mswServer.use(...mockBotApiMock({ tradeRecords: [record] }));
const countLoads = () => {
    const loads: string[] = [];
    mswServer.events.on("request:start", ({ request }) => {
        if (new URL(request.url).pathname.endsWith(LIST_PATH)) loads.push(request.url);
    });
    return loads;
};
const failedQueries = (queryClient: QueryClient) =>
    queryClient.getQueryCache().findAll({ predicate: ({ state }) => state.status === "error" });
const renderLocked = async (tradeLockEndsAt: string | null) => {
    botAnswers(lockedTrade(tradeLockEndsAt));
    const clock = createFakeClock();
    const loads = countLoads();
    const { queryClient } = renderApp(TRADES_PATH, { clock });
    await screen.findByText("Trade locked");
    return { clock, loads, queryClient, pass: (ms: number) => act(async () => clock.advance(ms)) };
};

describe("TradesPage trade lock", () => {
    afterEach(() => {
        mswServer.events.removeAllListeners();
        setScreenWidth(COMPUTER_WIDTH);
    });

    it("Should show the time left under the status and count down with no request", async () => {
        const { loads, pass } = await renderLocked(endsIn(2 * DAY + 4 * HOUR));
        expect(screen.getByText("2d 4h left")).toBeInTheDocument();

        await pass(2 * DAY + 48 * MINUTE);
        expect(screen.getByText("3h 12m left")).toBeInTheDocument();
        await pass(3 * HOUR);
        expect(screen.getByText("12m left")).toBeInTheDocument();

        expect(loads).toHaveLength(FIRST_LOAD);
    });

    it("Should show the exact local end on keyboard focus and to screen readers", async () => {
        const user = userEvent.setup();
        await renderLocked(endsIn(2 * HOUR + 5 * SECOND));
        const timeLeft = screen.getByRole("button", { name: /^2h left, ends Dec 21, 2026, 5:30:05\sPM$/ });

        screen.getAllByRole("columnheader").at(LAST)?.querySelector("button")?.focus();
        await user.tab();

        expect(timeLeft).toHaveFocus();
        expect(await screen.findByText(/^Ends Dec 21, 2026, 5:30:05\sPM$/)).toBeInTheDocument();
    });

    it("Should show the exact local end on hover", async () => {
        const user = userEvent.setup();
        await renderLocked(endsIn(2 * HOUR));

        await user.hover(screen.getByRole("button", { name: /^2h left/ }));

        expect(await screen.findByText(/^Ends Dec 21, 2026, 5:30:00\sPM$/)).toBeInTheDocument();
    });

    it("Should show only the status, and run no clock, without an end", async () => {
        const { clock } = await renderLocked(null);

        expect(screen.queryByText(/left/)).not.toBeInTheDocument();
        expect(clock.running()).toBe(0);
    });

    it("Should load the trades once more when the lock ends and show the new status", async () => {
        const { clock, loads, pass } = await renderLocked(endsIn(MINUTE));
        botAnswers({ ...lockedTrade(endsIn(MINUTE)), status: "tradable" });

        await pass(MINUTE + 10 * SECOND);
        expect(await screen.findByText("Tradable")).toBeInTheDocument();
        await pass(HOUR);

        expect(loads).toHaveLength(FIRST_LOAD + 1);
        expect(clock.running()).toBe(0);
    });

    it("Should try only twice more while the bot still says locked", async () => {
        const { loads, pass } = await renderLocked(endsIn(MINUTE));

        await pass(MINUTE + 10 * SECOND);
        await pass(30 * SECOND);
        await pass(2 * MINUTE);
        await pass(DAY);

        await waitFor(() => expect(loads).toHaveLength(FIRST_LOAD + ALL_CHECKS));
        expect(screen.getByText("Trade locked")).toBeInTheDocument();
        expect(screen.queryByText(/left/)).not.toBeInTheDocument();
    });

    it("Should keep the trades on screen when loading them at the lock's end fails", async () => {
        const { queryClient, pass } = await renderLocked(endsIn(MINUTE));
        mswServer.use(listTradeRecordsFailureMock());

        await pass(MINUTE + 10 * SECOND);

        await waitFor(() => expect(failedQueries(queryClient)).toHaveLength(1));
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(screen.getByText("Trade locked")).toBeInTheDocument();
    });

    it("Should show the time left on the phone's card too", async () => {
        setScreenWidth(PHONE_WIDTH);
        await renderLocked(endsIn(12 * MINUTE));

        expect(within(screen.getByRole("article", { name: NAME })).getByText("12m left")).toBeInTheDocument();
    });
});
