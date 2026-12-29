import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mswServer } from "@/__setup__/msw-server";
import { captureRequests } from "@/features/wanted-items/__mocks__/capture-requests.mock";
import { bodyRows, renderTrades, rowWith, tradesTable } from "./__builders__/render-trades";

const TRADE_RECORDS_PATH = "/trade-records";
const MAIN_ACCOUNT_ID = "9000003";
const KARAMBIT = "★ Karambit | Doppler (Factory New) - Phase 2";
const MOST_ABOVE_REFERENCE = "+2.15%";
const NAME_TAG = "Name Tag";

const lastListQuery = (urls: Array<URL>) =>
    urls.filter(({ pathname }) => pathname === TRADE_RECORDS_PATH).at(-1)?.searchParams;

const returnHeader = () => within(tradesTable()).getByRole("columnheader", { name: /Return/ });

const percentOffHeader = () => within(tradesTable()).getByRole("columnheader", { name: "% off" });

describe("TradesPage filters, sorting and pages", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should ask for the current account's trades with their daily return", async () => {
        const urls = captureRequests();

        await renderTrades();

        expect(Object.fromEntries(lastListQuery(urls) ?? [])).toMatchObject({
            accountId: MAIN_ACCOUNT_ID,
            include: "dailyReturn",
        });
    });

    it("Should list only the trades in the chosen status and keep it in the URL", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.click(screen.getByRole("combobox", { name: "Status" }));
        await user.click(await screen.findByRole("option", { name: "Listed" }));

        await waitFor(() => expect(bodyRows()).toHaveLength(2));
        expect(router.state.location.search).toMatchObject({ status: "listed" });
    });

    it("Should list only the trades of the chosen origin and keep it in the URL", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.click(screen.getByRole("button", { name: "Unknown" }));

        await waitFor(() => expect(bodyRows()).toHaveLength(1));
        expect(router.state.location.search).toMatchObject({ origin: "unknown" });
    });

    it("Should search the skins by name and keep the search in the URL", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.type(screen.getByRole("searchbox", { name: "Search skins" }), "karambit");

        await waitFor(() => expect(bodyRows()).toHaveLength(1));
        expect(rowWith(KARAMBIT)).toBeDefined();
        expect(router.state.location.search).toMatchObject({ q: "karambit" });
    });

    it("Should open with the filters a link carries", async () => {
        await renderTrades("?status=listed&origin=unknown");

        expect(bodyRows()).toHaveLength(1);
        expect(rowWith(NAME_TAG)).toBeDefined();
    });

    it("Should sort by return, the highest first, from its column header", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.click(within(returnHeader()).getByRole("button"));

        await waitFor(() => expect(returnHeader()).toHaveAttribute("aria-sort", "descending"));
        expect(router.state.location.search).toEqual({ sort: "return" });
    });

    it("Should sort by % off from its column header, the furthest above the reference price first", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.click(within(percentOffHeader()).getByRole("button"));

        await waitFor(() => expect(bodyRows()[0]).toHaveTextContent(MOST_ABOVE_REFERENCE));
        expect(router.state.location.search).toEqual({ sort: "aboveReference" });
    });

    it("Should flip the order when the sorted column is clicked again", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades("?sort=return&order=desc");

        await user.click(within(returnHeader()).getByRole("button"));

        await waitFor(() => expect(router.state.location.search).toMatchObject({ sort: "return", order: "asc" }));
    });

    it("Should leave the default sort out of the URL", async () => {
        const { router } = await renderTrades("?sort=boughtAt&order=desc&page=1");

        expect(router.state.location.search).toEqual({});
    });

    it("Should show the next page and keep it in the URL", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.click(screen.getByRole("button", { name: "Next page" }));

        expect(await screen.findByText("Showing 21–26 of 26 trades")).toBeInTheDocument();
        expect(router.state.location.search).toMatchObject({ page: 2 });
    });

    it("Should show more trades per page", async () => {
        const user = userEvent.setup();
        const { router } = await renderTrades();

        await user.click(screen.getByRole("combobox", { name: "Items per page" }));
        await user.click(await screen.findByRole("option", { name: "50" }));

        await waitFor(() => expect(bodyRows()).toHaveLength(26));
        expect(router.state.location.search).toMatchObject({ pageSize: 50 });
    });

    it("Should go to the last page when a link asks for a page past the end", async () => {
        const { router } = await renderTrades("?page=9");

        await waitFor(() => expect(router.state.location.search).toMatchObject({ page: 2 }));
        expect(await screen.findByText("Showing 21–26 of 26 trades")).toBeInTheDocument();
    });

    it("Should show the amounts in the chosen currency", async () => {
        const user = userEvent.setup();
        const urls = captureRequests();
        await renderTrades("?origin=manual");

        await user.click(screen.getByRole("combobox", { name: /Currency/ }));
        await user.click(await screen.findByRole("option", { name: "US dollars ($)" }));

        await waitFor(() => expect(lastListQuery(urls)?.get("currency")).toBe("USD"));
        expect(await screen.findByText("$19.04")).toBeInTheDocument();
    });
});
