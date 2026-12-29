import { describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import type { TestAppOptions } from "@/__builders__/test-app-options";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";

const MAIN_PATH = "/accounts/9000003/wanted-items";
const DISABLED_PAGES = ["Settings"];
const NAV_ITEMS = ["Dashboard", "Wanted items", "Auctions", "Trades", "Settings", "Sign out"];
const NAV_LISTS = ["Bot", "App"];
const ADD = { name: "Add wanted item" };
const TOGGLE = { name: "Toggle sidebar" };

const MAIN_NAVIGATION = { name: "Main" };

const isHiddenFromUser = (element: HTMLElement) => element.closest('[aria-hidden="true"]') !== null;

const isLabelHidden = (label: string) =>
    isHiddenFromUser(within(screen.getByRole("navigation", MAIN_NAVIGATION)).getByText(label));

const listItemsOf = (name: string) =>
    within(screen.getByRole("list", { name }))
        .getAllByRole("listitem")
        .map((item) => item.textContent);

const renderShell = async (options: TestAppOptions = {}) => {
    mswServer.use(...mockBotApiMock());
    renderApp(MAIN_PATH, options);
    return screen.findByRole("button", { name: /Switch account/ });
};

describe("AccountPage", () => {
    it("Should list only the app's pages in the sidebar", async () => {
        await renderShell();

        expect(NAV_LISTS.flatMap(listItemsOf)).toEqual(NAV_ITEMS);
    });

    it("Should link to the wanted items as the current page", async () => {
        await renderShell();

        expect(screen.getByRole("link", { name: "Wanted items" })).toHaveAttribute("aria-current", "page");
    });

    it("Should link to the account's trades", async () => {
        await renderShell();

        expect(screen.getByRole("link", { name: "Trades" })).toHaveAttribute("href", "/accounts/9000003/trades");
    });

    it("Should link to the account's auctions", async () => {
        await renderShell();

        expect(screen.getByRole("link", { name: "Auctions" })).toHaveAttribute("href", "/accounts/9000003/auctions");
    });

    it("Should link to the account's dashboard", async () => {
        await renderShell();

        expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/accounts/9000003/dashboard");
    });

    it.each(DISABLED_PAGES)("Should show %s as a page that doesn't exist yet", async (name) => {
        await renderShell();

        expect(screen.getByRole("button", { name })).toHaveAttribute("aria-disabled", "true");
    });

    it("Should show the account's name, CSGOEmpire id and coin balance", async () => {
        const accountChip = await renderShell();

        expect(accountChip).toHaveTextContent(/Sample main\s*#9000003\s*12,480\.36/);
    });

    it("Should switch to another account's wanted items from the account menu", async () => {
        const user = userEvent.setup();
        await user.click(await renderShell());

        await user.click(await screen.findByRole("menuitem", { name: /Sample alt/ }));

        await waitFor(() =>
            expect(screen.getByRole("button", { name: /Switch account/ })).toHaveTextContent("Sample alt"),
        );
    });

    it("Should collapse the sidebar to icons that keep their names", async () => {
        const user = userEvent.setup();
        await renderShell();

        await user.click(screen.getByRole("button", TOGGLE));

        expect(screen.getByRole("button", TOGGLE)).toHaveAttribute("aria-expanded", "false");
        expect(NAV_ITEMS.every(isLabelHidden)).toBe(true);
        expect(screen.getByRole("link", { name: "Wanted items" })).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "bot-cs" })).toBeInTheDocument();
    });

    it("Should expand the collapsed sidebar again", async () => {
        const user = userEvent.setup();
        await renderShell();
        await user.click(screen.getByRole("button", TOGGLE));

        await user.click(screen.getByRole("button", TOGGLE));

        expect(screen.getByRole("button", TOGGLE)).toHaveAttribute("aria-expanded", "true");
        expect(isLabelHidden("Dashboard")).toBe(false);
    });

    it("Should start collapsed when the sidebar was collapsed before the reload", async () => {
        document.cookie = "sidebar_state=false; path=/";
        await renderShell();

        expect(screen.getByRole("button", TOGGLE)).toHaveAttribute("aria-expanded", "false");
    });

    it("Should open the item search only through the add button in the top bar", async () => {
        const user = userEvent.setup();
        await renderShell();
        expect(screen.queryByRole("button", { name: /Search any item/ })).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", ADD));

        expect(await screen.findByRole("dialog", { name: "Search any item" })).toBeInTheDocument();
    });

    it.each(["trades", "dashboard"])("Should open the item search with ⌘K on the %s page", async (page) => {
        const user = userEvent.setup();
        mswServer.use(...mockBotApiMock());
        renderApp(`/accounts/9000003/${page}`);
        await screen.findByRole("button", { name: /Switch account/ });

        await user.keyboard("{Meta>}k{/Meta}");

        expect(await screen.findByRole("combobox", { name: "Search any item" })).toHaveFocus();
    });

    it("Should open the item search with ⌘K", async () => {
        const user = userEvent.setup();
        await renderShell();

        await user.keyboard("{Meta>}k{/Meta}");

        expect(await screen.findByRole("combobox", { name: "Search any item" })).toHaveFocus();
    });

    it("Should open the item search with Ctrl K", async () => {
        const user = userEvent.setup();
        await renderShell();

        await user.keyboard("{Control>}k{/Control}");

        expect(await screen.findByRole("combobox", { name: "Search any item" })).toBeInTheDocument();
    });

    it.each([
        ["meta", "⌘K", "Meta+K"],
        ["ctrl", "Ctrl K", "Control+K"],
    ] as const)("Should show the %s search shortcut as %s", async (shortcutModifier, hint, ariaShortcut) => {
        await renderShell({ shortcutModifier });

        const add = screen.getByRole("button", ADD);

        expect(add).toHaveTextContent(hint);
        expect(add).toHaveAttribute("aria-keyshortcuts", ariaShortcut);
    });

    it.each([
        ["meta", "Meta+B"],
        ["ctrl", "Control+B"],
    ] as const)("Should announce the %s sidebar shortcut as %s", async (shortcutModifier, ariaShortcut) => {
        await renderShell({ shortcutModifier });

        expect(screen.getByRole("button", TOGGLE)).toHaveAttribute("aria-keyshortcuts", ariaShortcut);
    });

    it("Should keep the sidebar shortcut hint out of what screen readers announce", async () => {
        const user = userEvent.setup();
        await renderShell({ shortcutModifier: "meta" });

        await user.hover(screen.getByRole("button", TOGGLE));

        expect(isHiddenFromUser(await screen.findByText("⌘B"))).toBe(true);
    });

    it.each([
        ["meta", "⌘B"],
        ["ctrl", "Ctrl B"],
    ] as const)("Should show the %s sidebar shortcut as %s", async (shortcutModifier, hint) => {
        const user = userEvent.setup();
        await renderShell({ shortcutModifier });

        await user.hover(screen.getByRole("button", TOGGLE));

        expect(await screen.findByText(hint)).toBeInTheDocument();
    });
});
