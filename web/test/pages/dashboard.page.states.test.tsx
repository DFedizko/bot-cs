import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { FAKE_NOW } from "@/__fakes__/create-fake-user-calendar";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { tradesSummaryPendingMock } from "@/features/dashboard/__mocks__/trades-summary-pending.mock";
import { dashboardMock } from "@/features/dashboard/__mocks__/dashboard.mock";
import {
    balanceUnknownMock,
    profitOverTimeFailureMock,
    tradesSummaryFailureMock,
} from "@/features/dashboard/__mocks__/dashboard-failure.mock";
import { captureDashboardQueries } from "./__builders__/capture-dashboard-queries";
import { DASHBOARD_PATH, renderDashboard } from "./__builders__/render-dashboard";

const LATER = "2026-12-21T16:05:00-03:00";
const LATER_ISO = "2026-12-21T19:05:00.000Z";
const RANGE_ASKED = "Dec 1, 00:00 – Dec 21, 15:30";

const NO_TRADES = { creditedTrades: 0, totalProfitCents: 0, averageReturnBps: null, averageCycleTimeMs: null };
const NO_FORECAST = { bars: [], dailyReturnPpm: null, monthlyGrowthPpm: null };

describe("DashboardPage states", () => {
    afterEach(() => {
        mswServer.events.removeAllListeners();
    });

    it("Should keep the layout with skeletons while the dashboard loads", async () => {
        mswServer.use(tradesSummaryPendingMock(), ...dashboardMock(), ...mockBotApiMock());

        renderApp(DASHBOARD_PATH);

        expect(await screen.findByRole("list", { name: "Loading the summary" })).toHaveAttribute("aria-busy", "true");
    });

    it("Should say no trade was credited in a period without trades", async () => {
        await renderDashboard({ bodies: { summary: NO_TRADES } });

        expect(await screen.findByText("No trades credited in this period")).toBeInTheDocument();
    });

    it("Should show a dash for an average the period can't compute", async () => {
        await renderDashboard({ bodies: { summary: NO_TRADES } });

        expect(screen.getByRole("article", { name: "Average return" })).toHaveTextContent("—");
    });

    it.each([
        ["no_credited_trade_with_cost", "No credited trade with a known cost in this period"],
        ["unknown_cycle_time", "The credited trades have no cycle time yet"],
    ] as const)("Should say why there is no forecast when the bot says %s", async (gap, reason) => {
        await renderDashboard({ bodies: { forecast: { ...NO_FORECAST, gap } } });

        expect(screen.getByRole("region", { name: "Capital forecast" })).toHaveTextContent(reason);
    });

    it("Should say the bot doesn't know the balance yet when it can't forecast the account", async () => {
        mswServer.use(balanceUnknownMock(), ...dashboardMock(), ...mockBotApiMock());

        renderApp(DASHBOARD_PATH);

        expect(await screen.findByRole("alert")).toHaveTextContent("The bot doesn't know this account's balance yet");
    });

    it("Should show an error with a way to try again when the summary doesn't load", async () => {
        mswServer.use(tradesSummaryFailureMock(), ...dashboardMock(), ...mockBotApiMock());

        renderApp(DASHBOARD_PATH);

        expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load the summary");
    });

    it("Should still chart the profit when the summary doesn't load", async () => {
        mswServer.use(tradesSummaryFailureMock(), ...dashboardMock(), ...mockBotApiMock());

        renderApp(DASHBOARD_PATH);

        expect(await screen.findByRole("figure", { name: "Realized profit per day" })).toBeInTheDocument();
    });

    it("Should ask for the period up to the time of the new request when trying again", async () => {
        const user = userEvent.setup();
        const clock = { now: FAKE_NOW };
        mswServer.use(profitOverTimeFailureMock(), ...dashboardMock(), ...mockBotApiMock());
        renderApp(DASHBOARD_PATH, { calendar: { now: () => clock.now } });
        await screen.findByText(/Couldn't load the profit/);
        mswServer.resetHandlers(...dashboardMock(), ...mockBotApiMock());
        const queries = captureDashboardQueries("profit-over-time");
        clock.now = LATER;

        await user.click(screen.getByRole("button", { name: "Try again" }));

        await waitFor(() => expect(queries.map((query) => query.get("to"))).toEqual([LATER_ISO]));
    });

    it("Should show the range of the period it asked for, even when the time moves on", async () => {
        const user = userEvent.setup();
        const clock = { now: FAKE_NOW };
        await renderDashboard({ calendar: { now: () => clock.now } });
        clock.now = LATER;

        await user.click(screen.getByRole("button", { name: RANGE_ASKED }));

        expect(screen.getByRole("button", { name: RANGE_ASKED })).toBeInTheDocument();
    });

    it("Should not say a new period is empty while it loads", async () => {
        const user = userEvent.setup();
        await renderDashboard({ search: "?period=today", bodies: { summary: NO_TRADES } });
        await screen.findByText("No trades credited in this period");
        mswServer.use(tradesSummaryPendingMock());

        await user.click(screen.getByRole("combobox", { name: "Period" }));
        await user.click(await screen.findByRole("option", { name: "This month" }));

        expect(await screen.findByLabelText("Loading the profit")).toBeInTheDocument();
    });

    it("Should load the chart again when asked to try again", async () => {
        const user = userEvent.setup();
        mswServer.use(profitOverTimeFailureMock(), ...dashboardMock(), ...mockBotApiMock());
        renderApp(DASHBOARD_PATH);
        await screen.findByText(/Couldn't load the profit/);
        mswServer.resetHandlers(...dashboardMock(), ...mockBotApiMock());

        await user.click(screen.getByRole("button", { name: "Try again" }));

        expect(await screen.findByRole("figure", { name: "Realized profit per day" })).toBeInTheDocument();
    });
});
