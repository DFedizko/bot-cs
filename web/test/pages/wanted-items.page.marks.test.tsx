import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { captureRequests } from "@/features/wanted-items/__mocks__/capture-requests.mock";
import { findAddedItemsFailureMock } from "@/features/wanted-items/__mocks__/find-added-items-failure.mock";
import { openAddDialog, searchCatalog } from "./__builders__/open-add-dialog";
import { openEditDialog } from "./__builders__/open-edit-dialog";
import { renderWantedItems } from "./__builders__/render-wanted-items";

const ASIIMOV = "AWP | Asiimov (Factory New)";
const REDLINE = "AK-47 | Redline (Factory New)";
const VALUE_ITEM = "StatTrak™ AK-47 | Redline (Factory New)";
const FADE = "AWP | Fade (Factory New)";
const STATTRAK_ASIIMOV = "StatTrak™ AWP | Asiimov (Factory New)";
const ALT_ACCOUNT_PATH = "/accounts/7104022/wanted-items";
const EDIT = { name: "Edit wanted item" };
const ROWS_PER_PAGE = 25;

const optionOf = (itemName: string) =>
    screen.getAllByRole("option").find((option) => option.getAttribute("data-value") === itemName);

const expectOption = (itemName: string, label: string) =>
    waitFor(() => expect(optionOf(itemName)).toHaveAccessibleName(label));

const searchWithShortcut = async (user: UserEvent, text: string) => {
    await user.keyboard("{Meta>}k{/Meta}");
    await user.type(await screen.findByRole("combobox", { name: "Search any item" }), text);
};

describe("WantedItemsPage added marks", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should mark the results already added with their max, and only them", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "awp factory");

        await expectOption(ASIIMOV, `${ASIIMOV}, added, max −3%`);
        expect(optionOf(ASIIMOV)).toHaveTextContent(/Added.*Max.*−3%/);
        expect(optionOf(FADE)).toHaveAccessibleName(FADE);
        expect(optionOf(FADE)).not.toHaveTextContent("Added");
    });

    it("Should say that an added item is paused", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "redline factory");

        await expectOption(REDLINE, `${REDLINE}, added, paused, max −5%`);
        expect(optionOf(REDLINE)).toHaveTextContent(/Added.*Paused.*Max.*−5%/);
    });

    it("Should show a fixed max like the cards do", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await searchCatalog(user, "redline factory");

        await expectOption(VALUE_ITEM, `${VALUE_ITEM}, added, max 87.50 coins`);
    });

    it("Should ask once for the names of each page of results", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const requests = captureRequests();

        await searchCatalog(user, "awp");

        await expectOption(ASIIMOV, `${ASIIMOV}, added, max −3%`);
        const lookups = requests.map(({ searchParams }) => searchParams).filter((params) => params.has("names"));
        expect(lookups.map((params) => [params.getAll("names").length, params.get("pageSize")])).toEqual([
            [ROWS_PER_PAGE, String(ROWS_PER_PAGE)],
        ]);
    });

    it("Should mark the results of the pages further down", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "awp");
        await expectOption(ASIIMOV, `${ASIIMOV}, added, max −3%`);

        await user.keyboard("{ArrowDown>66/}");

        await waitFor(() => expect(optionOf(STATTRAK_ASIIMOV)?.getAttribute("aria-label")).toContain("added"));
    });

    it("Should edit an added item instead of adding it", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "asiimov factory");
        await user.click(await screen.findByRole("option", { name: `${ASIIMOV}, added, max −3%` }));

        const dialog = await screen.findByRole("dialog", EDIT);

        expect(within(dialog).getByRole("textbox", { name: "Max price vs recommended" })).toHaveValue("-3");
        expect(screen.getAllByRole("dialog", EDIT)).toHaveLength(1);
        expect(screen.queryByRole("dialog", { name: "Add wanted item" })).not.toBeInTheDocument();
    });

    it("Should add an item that isn't added", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        const dialog = await openAddDialog(user, "awp fade factory", FADE);

        expect(dialog).toBeInTheDocument();
    });

    it.each(["trades", "dashboard"])("Should edit an added item from the %s page", async (page) => {
        const user = userEvent.setup();
        mswServer.use(...mockBotApiMock());
        renderApp(`/accounts/6528461/${page}`);
        await screen.findByRole("button", { name: /Switch account/ });
        await searchWithShortcut(user, "asiimov factory");
        await user.click(await screen.findByRole("option", { name: `${ASIIMOV}, added, max −3%` }));
        const dialog = await screen.findByRole("dialog", EDIT);

        await user.click(within(dialog).getByRole("button", { name: "−5%" }));
        await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

        await waitFor(() => expect(dialog.isConnected).toBe(false));
        await searchWithShortcut(user, "asiimov factory");
        await expectOption(ASIIMOV, `${ASIIMOV}, added, max −5%`);
    });

    it("Should search without marks when they can't be looked up", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        mswServer.use(findAddedItemsFailureMock());

        const dialog = await openAddDialog(user, "asiimov factory", ASIIMOV);

        expect(dialog).toBeInTheDocument();
    });

    it("Should mark an item right after it is added", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const dialog = await openAddDialog(user, "awp fade factory", FADE);
        await user.click(within(dialog).getByRole("button", { name: "−5%" }));
        await user.click(within(dialog).getByRole("button", { name: "Add wanted item" }));
        await waitFor(() => expect(dialog.isConnected).toBe(false));

        await searchCatalog(user, "awp fade factory");

        await expectOption(FADE, `${FADE}, added, max −5%`);
    });

    it("Should say an item is paused right after it is paused", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        await searchCatalog(user, "asiimov factory");
        await expectOption(ASIIMOV, `${ASIIMOV}, added, max −3%`);
        await user.keyboard("{Escape}");
        await user.click(within(await screen.findByRole("article", { name: ASIIMOV })).getByRole("switch"));

        await searchCatalog(user, "asiimov factory");

        await expectOption(ASIIMOV, `${ASIIMOV}, added, paused, max −3%`);
    });

    it("Should not mark an item once it is removed", async () => {
        const user = userEvent.setup();
        await renderWantedItems();
        const card = screen.getByRole("article", { name: ASIIMOV });
        await user.click(within(card).getByRole("button", { name: `Actions for ${ASIIMOV}` }));
        await user.click(await screen.findByRole("menuitem", { name: "Remove" }));
        const removal = await screen.findByRole("alertdialog");
        await user.click(within(removal).getByRole("button", { name: "Remove" }));
        await waitFor(() => expect(card.isConnected).toBe(false));

        await searchCatalog(user, "asiimov factory");

        await waitFor(() => expect(optionOf(STATTRAK_ASIIMOV)?.getAttribute("aria-label")).toContain("added"));
        expect(optionOf(ASIIMOV)).toHaveAccessibleName(ASIIMOV);
    });

    it("Should mark nothing for an account that wants none of the results", async () => {
        const user = userEvent.setup();
        mswServer.use(...mockBotApiMock());
        renderApp(ALT_ACCOUNT_PATH);
        await screen.findByRole("heading", { name: "No wanted items yet" });
        const requests = captureRequests();

        await searchWithShortcut(user, "asiimov factory");

        await waitFor(() => expect(requests.some(({ searchParams }) => searchParams.has("names"))).toBe(true));
        expect(optionOf(ASIIMOV)).toHaveAccessibleName(ASIIMOV);
    });

    it("Should still edit an item from its card", async () => {
        const user = userEvent.setup();
        await renderWantedItems();

        await openEditDialog(user, ASIIMOV);

        expect(screen.getAllByRole("dialog", EDIT)).toHaveLength(1);
    });
});
