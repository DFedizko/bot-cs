import { describe, expect, it } from "bun:test";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { findItems, renderWantedItems, WANTED_ITEMS_PATH } from "./__builders__/render-wanted-items";
import { searchCatalog } from "./__builders__/open-add-dialog";

const VANILLA_KARAMBIT = "★ Karambit";
const ASIIMOV_FN = "AWP | Asiimov (Factory New)";
const FIRST_AWP = "AWP | Asiimov (Battle-Scarred)";
const FIRST_AWP_FADE = "AWP | Fade (Battle-Scarred)";
const AWP_MATCHES = 130;
const SECOND_AWP = /^AWP \| Asiimov \(Factory New\)/;
const PART_OF_A_ROW = 100;
const SLOW_ANSWER_MS = 300;
const ROWS_PER_PAGE = 25;
const PAGES_TO_THE_END = 5;
const FIRST_POSITION = 1;

const walkDownPageByPage = (user: UserEvent, pages: number) =>
    Array.from({ length: pages }, (_, page) => (page + FIRST_POSITION) * ROWS_PER_PAGE + FIRST_POSITION).reduce<
        Promise<void>
    >(async (previous, position) => {
        await previous;
        await user.keyboard(`{ArrowDown>${ROWS_PER_PAGE}/}`);
        await waitFor(() =>
            expect(screen.getByRole("option", { selected: true })).toHaveAttribute("aria-posinset", String(position)),
        );
    }, Promise.resolve());
const ROWS_OF_ONE_PAGE = 25;

describe("WantedItemsPage search", () => {
    it("Should list the catalog items in the bot's order", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "asiimov factory");

        await screen.findByRole("option", { name: ASIIMOV_FN });
        expect(screen.getAllByRole("option").map((option) => option.getAttribute("data-value"))).toEqual([
            ASIIMOV_FN,
            "StatTrak™ AWP | Asiimov (Factory New)",
        ]);
    });

    it("Should list the results without category headings", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "asiimov factory");

        await screen.findByRole("option", { name: ASIIMOV_FN });
        expect(screen.queryByRole("group")).not.toBeInTheDocument();
    });

    it("Should count every match, not only the rows on screen", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "awp");

        expect(await screen.findByText(`${AWP_MATCHES} results`)).toBeInTheDocument();
    });

    it("Should render only the rows near the screen", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "awp");

        await screen.findByText(`${AWP_MATCHES} results`);
        expect(screen.getAllByRole("option").length).toBeLessThan(ROWS_OF_ONE_PAGE);
    });

    it("Should place each result in the whole list for assistive technology", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "awp");

        const first = await screen.findByRole("option", { name: FIRST_AWP });
        expect([first.getAttribute("aria-posinset"), first.getAttribute("aria-setsize")]).toEqual([
            "1",
            String(AWP_MATCHES),
        ]);
    });

    it("Should select the first result", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "awp");

        expect(await screen.findByRole("option", { name: FIRST_AWP, selected: true })).toBeInTheDocument();
    });

    it("Should move the selection down past the first page with the keyboard", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });

        await user.keyboard("{ArrowDown>26/}");

        expect(await screen.findByRole("option", { selected: true })).toHaveAttribute("aria-posinset", "27");
    });

    it("Should show loading rows where a page is still on its way", async () => {
        const user = userEvent.setup();
        mswServer.use(...mockBotApiMock({ latencyMs: SLOW_ANSWER_MS }));
        renderApp(WANTED_ITEMS_PATH);
        await findItems();
        await searchCatalog(user, "awp");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });

        await user.keyboard("{End}");

        expect(await screen.findAllByTestId("loading-row")).not.toHaveLength(0);
    });

    it("Should load the first rows again with Home after walking to the end", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });
        await walkDownPageByPage(user, PAGES_TO_THE_END);

        await user.keyboard("{Home}");

        expect(await screen.findByRole("option", { name: FIRST_AWP, selected: true })).toBeInTheDocument();
    });

    it("Should leave the arrow keys to the input while it composes text", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });

        fireEvent.keyDown(screen.getByRole("combobox", { name: "Search any item" }), {
            key: "ArrowDown",
            isComposing: true,
        });

        expect(screen.getByRole("option", { name: FIRST_AWP })).toHaveAttribute("aria-selected", "true");
    });

    it("Should select the row under the pointer", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });

        await user.hover(screen.getByRole("option", { name: SECOND_AWP }));

        expect(screen.getByRole("option", { name: SECOND_AWP })).toHaveAttribute("aria-selected", "true");
    });

    it("Should keep the list still when the pointer rests on a row cut by the edge", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        const list = await screen.findByRole("listbox");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });
        await act(() => list.scrollTo({ top: PART_OF_A_ROW }));
        const cutRow = await screen.findByRole("option", { name: SECOND_AWP });

        await user.hover(cutRow);

        expect(list.scrollTop).toBe(PART_OF_A_ROW);
    });

    it("Should start again from the first result for a new text", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        await screen.findByRole("option", { name: FIRST_AWP, selected: true });
        await user.keyboard("{ArrowDown>30/}");

        await user.type(screen.getByRole("combobox", { name: "Search any item" }), " fade");

        expect(await screen.findByRole("option", { name: FIRST_AWP_FADE, selected: true })).toHaveAttribute(
            "aria-posinset",
            "1",
        );
    });

    it("Should show each result's rarity, weapon and wear", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "asiimov factory");

        expect(await screen.findByRole("option", { name: "AWP | Asiimov (Factory New)" })).toHaveTextContent(
            /Covert.*AWP.*Factory New/,
        );
    });

    it("Should count the results", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "asiimov factory");

        expect(await screen.findByText("2 results")).toBeInTheDocument();
    });

    it("Should say when no item matches", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "karambti dopler");

        expect(await screen.findByText("No items match “karambti dopler”")).toBeInTheDocument();
    });

    it("Should ask for two characters before searching", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "a");

        expect(screen.getByText("Type at least 2 characters to search the catalog.")).toBeInTheDocument();
    });

    it("Should count no results before searching", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "a");

        expect(screen.queryByText(/results?$/)).not.toBeInTheDocument();
    });

    it("Should open the add dialog for the item chosen with the keyboard", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "★ karambit");
        await screen.findByRole("option", { name: VANILLA_KARAMBIT });

        await user.keyboard("{Enter}");

        const dialog = await screen.findByRole("dialog", { name: "Add wanted item" });
        expect(within(dialog).getByRole("heading", { name: VANILLA_KARAMBIT })).toBeInTheDocument();
    });

    it("Should open the search from the add button of the top bar", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await user.click(screen.getByRole("button", { name: "Add wanted item" }));

        expect(await screen.findByRole("combobox", { name: "Search any item" })).toHaveFocus();
    });

    it("Should open the search from the add button of an account that wants nothing yet", async () => {
        const user = userEvent.setup();
        mswServer.use(...mockBotApiMock());
        renderApp("/accounts/9000004/wanted-items");
        const empty = await screen.findByRole("region", { name: "No wanted items yet" });

        await user.click(within(empty).getByRole("button", { name: "Add wanted item" }));

        expect(await screen.findByRole("combobox", { name: "Search any item" })).toHaveFocus();
    });
});
