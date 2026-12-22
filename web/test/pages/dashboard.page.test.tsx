import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { captureDashboardQueries } from "./__builders__/capture-dashboard-queries";
import { cardOf, renderDashboard } from "./__builders__/render-dashboard";

const PERIOD = { name: "Period" };
const MONTH_START = "2026-12-01T03:00:00.000Z";
const NOW = "2026-12-21T18:30:00.000Z";
const TIME_ZONE = "America/Sao_Paulo";
const SUNDAY_START = "2026-12-20T03:00:00.000Z";
const MONDAY = 1;
const MONDAY_START = "2026-12-21T03:00:00.000Z";
const TODAY_START = MONDAY_START;

const choosePeriod = async (name: string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", PERIOD));
    await user.click(await screen.findByRole("option", { name }));
};

const lastQuery = (queries: Array<URLSearchParams>) => Object.fromEntries(queries[queries.length - 1] ?? []);

describe("DashboardPage", () => {
    afterEach(() => {
        mswServer.events.removeAllListeners();
    });

    it.each([
        ["Average return", "+8.12%"],
        ["Average cycle time", "15d 4h"],
        ["Realized profit", "+182.50"],
        ["Average daily return", "+0.52%"],
        ["Money in open trades", "643.00"],
        ["Credited trades", "42"],
    ])("Should show the %s card of the period", async (label, value) => {
        await renderDashboard();

        expect(cardOf(label)).toHaveTextContent(value);
    });

    it("Should ask the bot for this month, up to now, in the browser's time zone and the chosen currency", async () => {
        const queries = captureDashboardQueries("summary");

        await renderDashboard();

        expect(lastQuery(queries)).toEqual({ from: MONTH_START, to: NOW, timeZone: TIME_ZONE, currency: "COIN" });
    });

    it("Should start this week on the user's locale's first day", async () => {
        const queries = captureDashboardQueries("summary");
        await renderDashboard();

        await choosePeriod("This week");

        await waitFor(() => expect(lastQuery(queries)).toMatchObject({ from: SUNDAY_START, to: NOW }));
    });

    it("Should start this week on Monday where the locale says so", async () => {
        const queries = captureDashboardQueries("summary");
        await renderDashboard({ calendar: { weekStartsOn: MONDAY } });

        await choosePeriod("This week");

        await waitFor(() => expect(lastQuery(queries)).toMatchObject({ from: MONDAY_START }));
    });

    it("Should keep the chosen period in the link", async () => {
        const { router } = await renderDashboard();

        await choosePeriod("Last year");

        await waitFor(() => expect(router.state.location.search).toEqual({ period: "last-year" }));
    });

    it("Should reopen the period of a link", async () => {
        const queries = captureDashboardQueries("summary");

        await renderDashboard({ search: "?period=today" });

        expect(lastQuery(queries)).toMatchObject({ from: TODAY_START, to: NOW });
    });

    it("Should leave this month, the default, out of the link", async () => {
        const { router } = await renderDashboard({ search: "?period=this-month" });

        expect(router.state.location.search).toEqual({});
    });

    it("Should keep a card's note out of the card", async () => {
        await renderDashboard();

        expect(
            within(cardOf("Money in open trades")).queryByText(/without a known cost/, { ignore: ".sr-only" }),
        ).toBeNull();
    });

    it("Should show a card's note when the pointer rests on its info icon", async () => {
        const user = userEvent.setup();
        await renderDashboard();
        const icon = within(cardOf("Money in open trades")).getByRole("button", { name: "About Money in open trades" });

        await user.pointer([{ target: icon }, { target: icon, coords: { clientX: 1, clientY: 1 } }]);

        expect(await screen.findByText("1 without a known cost", { ignore: ".sr-only" })).toBeVisible();
    });

    it("Should show a card's note when its info icon is tapped", async () => {
        const user = userEvent.setup();
        await renderDashboard();

        await user.click(
            within(cardOf("Money in open trades")).getByRole("button", { name: "About Money in open trades" }),
        );

        expect(await screen.findByText("1 without a known cost", { ignore: ".sr-only" })).toBeVisible();
    });

    it("Should describe a card's info icon with its note for screen readers", async () => {
        await renderDashboard();

        expect(
            within(cardOf("Money in open trades")).getByRole("button", { name: "About Money in open trades" }),
        ).toHaveAccessibleDescription("1 without a known cost");
    });

    it("Should chart the realized profit of each bucket the bot returns", async () => {
        await renderDashboard();

        const chart = screen.getByRole("figure", { name: "Realized profit per day" });

        expect(
            within(chart)
                .getAllByRole("row")
                .map((row) => row.textContent),
        ).toEqual(["DayProfit", "Dec 1, 2026+12.50", "Dec 2, 20260.00", "Dec 3, 2026-3.00"]);
    });

    it("Should forecast the capital month by month with its starting capital and growth rate", async () => {
        await renderDashboard();

        const forecast = screen.getByRole("region", { name: "Capital forecast" });

        expect(forecast).toHaveTextContent(/Starting capital.*1,050\.00.*Growth.*\+35\.34% a month/);
        expect(
            within(forecast)
                .getAllByRole("row")
                .map((row) => row.textContent),
        ).toEqual(["MonthCapital", "Jan 20271,421.12", "Feb 20271,923.41"]);
    });

    it("Should forecast 12 months by default and the number of months chosen", async () => {
        const queries = captureDashboardQueries("capital-forecast");
        const user = userEvent.setup();
        await renderDashboard();

        await user.click(screen.getByRole("radio", { name: "6 months" }));

        await waitFor(() => expect(queries.map((query) => query.get("months"))).toEqual(["12", "6"]));
    });

    it("Should mark Dashboard as the current page in the sidebar", async () => {
        await renderDashboard();

        expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    });
});
