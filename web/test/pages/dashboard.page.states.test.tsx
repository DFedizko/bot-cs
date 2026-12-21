import { describe, expect, it } from "bun:test";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { tradesSummaryPendingMock } from "@/features/dashboard/__mocks__/trades-summary-pending.mock";
import { dashboardMock } from "@/features/dashboard/__mocks__/dashboard.mock";
import {
    balanceUnknownMock,
    profitOverTimeFailureMock,
    tradesSummaryFailureMock,
} from "@/features/dashboard/__mocks__/dashboard-failure.mock";
import { DASHBOARD_PATH, renderDashboard } from "./__builders__/render-dashboard";

const NO_TRADES = { creditedTrades: 0, totalProfitCents: 0, averageReturnBps: null, averageCycleTimeMs: null };
const NO_FORECAST = { bars: [], dailyReturnPpm: null, monthlyGrowthPpm: null };

describe("DashboardPage states", () => {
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
