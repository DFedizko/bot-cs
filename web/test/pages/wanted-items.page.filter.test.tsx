import { describe, expect, it } from "bun:test";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { mockWantedItemBuilder } from "@/shared/adapters/mock-bot-api/__builders__/mock-wanted-item.builder";
import { filterInput, filterItems } from "./__builders__/filter-items";
import { itemNames, renderWantedItems, WANTED_ITEMS_PATH } from "./__builders__/render-wanted-items";

const ACTIVE_ITEM = mockWantedItemBuilder({ enabled: true });
const REDLINES = 10;
const PAUSED_REDLINES = 3;
const STICKERS = ["Sticker | Crown (Foil)", "Sticker | Titan (Holo) | Katowice 2014"];
const NO_ITEM = "zzz";
const NO_MATCH = `No wanted items match “${NO_ITEM}”`;
const CLEAR = { name: "Clear the text" };
const EMPTY_ACCOUNT_PATH = "/accounts/7104022/wanted-items";

const expectCount = (count: number) => waitFor(async () => expect(await itemNames()).toHaveLength(count));

describe("WantedItemsPage filter", () => {
    it("Should list every item of the whole list whose name holds the words, in any order", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await filterItems(user, "REDLINE ak");

        await expectCount(REDLINES);
        expect((await itemNames()).every((name) => name?.includes("AK-47 | Redline"))).toBe(true);
    });

    it("Should find an item of another page", async () => {
        const user = userEvent.setup();
        await renderWantedItems("?page=2");

        await filterItems(user, "sticker");

        await waitFor(async () => expect(await itemNames()).toEqual(STICKERS));
    });

    it("Should keep the text in the URL, back on page 1, without a history entry per letter", async () => {
        const user = userEvent.setup();
        const { router } = await renderWantedItems("?page=2&sort=name-asc");
        const entries = router.history.length;

        await filterItems(user, "redline");

        await waitFor(() => expect(router.state.location.search).toEqual({ q: "redline", sort: "name-asc" }));
        expect(router.history.length).toBe(entries);
    });

    it("Should open with the text a link carries", async () => {
        await renderWantedItems("?q=sticker");

        expect(filterInput()).toHaveValue("sticker");
        expect(await itemNames()).toEqual(STICKERS);
    });

    it("Should show the text of another history entry", async () => {
        const { router } = await renderWantedItems("?q=sticker");

        await act(() => router.navigate({ to: ".", search: { q: "redline" } }));

        await waitFor(() => expect(filterInput()).toHaveValue("redline"));
        await expectCount(REDLINES);
        act(() => router.history.back());
        await waitFor(() => expect(filterInput()).toHaveValue("sticker"));
    });

    it("Should combine with the paused filter and keep the counts of the whole list", async () => {
        const user = userEvent.setup();
        await renderWantedItems("?filter=paused");

        await filterItems(user, "redline");

        await expectCount(PAUSED_REDLINES);
        expect(screen.getByRole("button", { name: /^Paused/ })).toHaveTextContent("6");
    });

    it("Should keep the letters still being typed when another filter is chosen", async () => {
        const user = userEvent.setup();
        const { router } = await renderWantedItems();
        await filterItems(user, "redline");

        await user.click(screen.getByRole("button", { name: /^Paused/ }));

        await expectCount(PAUSED_REDLINES);
        expect(router.state.location.search).toMatchObject({ q: "redline", filter: "paused" });
    });

    it("Should clear the text with Escape", async () => {
        const user = userEvent.setup();
        const { router } = await renderWantedItems("?q=sticker");
        await user.click(filterInput());

        await user.keyboard("{Escape}");

        await waitFor(() => expect(router.state.location.search).toEqual({}));
        expect(filterInput()).toHaveValue("");
        expect(filterInput()).toHaveFocus();
    });

    it("Should clear the text with its button and go back to the input", async () => {
        const user = userEvent.setup();
        await renderWantedItems("?q=sticker");

        await user.click(screen.getByRole("button", CLEAR));

        await waitFor(async () => expect((await itemNames()).length).toBeGreaterThan(STICKERS.length));
        expect(filterInput()).toHaveFocus();
        expect(screen.queryByRole("button", CLEAR)).not.toBeInTheDocument();
    });

    it("Should keep the focus and the items on screen while typing", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const flashes: Array<string> = [];
        const observer = new MutationObserver(() => {
            if (screen.queryAllByRole("article").length === 0) flashes.push("empty");
        });
        observer.observe(document.body, { childList: true, subtree: true });

        await filterItems(user, "redline");

        await expectCount(REDLINES);
        observer.disconnect();
        expect(flashes).toEqual([]);
        expect(filterInput()).toHaveFocus();
    });

    it("Should say that nothing matches the text", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await filterItems(user, NO_ITEM);

        expect(await screen.findByText(NO_MATCH)).toBeInTheDocument();
        expect(filterInput()).toHaveFocus();
    });

    it("Should say which of the items it looked at when a filter is chosen too", async () => {
        await renderWantedItems("?filter=paused");
        const user = userEvent.setup();

        await filterItems(user, NO_ITEM);

        expect(await screen.findByText(`No paused wanted items match “${NO_ITEM}”`)).toBeInTheDocument();
    });

    it("Should search the catalog for the text that matches nothing", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await filterItems(user, "dragon lore");

        await user.click(await screen.findByRole("button", { name: "Search the catalog for “dragon lore”" }));

        expect(await screen.findByRole("combobox", { name: "Search any item" })).toHaveValue("dragon lore");
        expect(await screen.findByRole("option", { name: "AWP | Dragon Lore (Factory New)" })).toBeInTheDocument();
    });

    it("Should start the catalog search empty the next time", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await filterItems(user, "dragon lore");
        await user.click(await screen.findByRole("button", { name: "Search the catalog for “dragon lore”" }));
        await screen.findByRole("combobox", { name: "Search any item" });
        await user.keyboard("{Escape}");

        await user.keyboard("{Meta>}k{/Meta}");

        await waitFor(() => expect(screen.getByRole("combobox", { name: "Search any item" })).toHaveValue(""));
    });

    it("Should list every item again when the text that matches nothing is cleared", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await filterItems(user, NO_ITEM);
        const message = await screen.findByRole("region", { name: NO_MATCH });

        await user.click(within(message).getByRole("button", { name: "Clear the filter" }));

        expect((await itemNames()).length).toBeGreaterThan(0);
        expect(filterInput()).toHaveValue("");
        expect(filterInput()).toHaveFocus();
    });

    it("Should not offer the catalog for a text too short to search it", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await filterItems(user, "@");

        expect(await screen.findByText("No wanted items match “@”")).toBeInTheDocument();
        expect(screen.queryAllByRole("button", { name: /Search the catalog/ })).toHaveLength(0);
    });

    it("Should keep the short message when only the chips match nothing", async () => {
        mswServer.use(...mockBotApiMock({ wantedItems: { "6528461": [ACTIVE_ITEM] } }));

        renderApp(`${WANTED_ITEMS_PATH}?filter=paused`);

        expect(await screen.findByText("No wanted items match this filter.")).toBeInTheDocument();
    });

    it("Should invite to add an item only when the account wants nothing, whatever the text", async () => {
        mswServer.use(...mockBotApiMock());

        renderApp(`${EMPTY_ACCOUNT_PATH}?q=${NO_ITEM}`);

        expect(await screen.findByRole("heading", { name: "No wanted items yet" })).toBeInTheDocument();
    });
});
