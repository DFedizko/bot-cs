import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { COMPUTER_WIDTH, PHONE_WIDTH, setScreenWidth } from "@/__builders__/set-screen-width";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";

const MAIN_PATH = "/accounts/9000003/wanted-items";
const OPEN_MENU = { name: "Open menu" };
const CLOSE_MENU = { name: "Close menu" };
const MENU = { name: "Menu" };

const openMenu = async () => {
    const user = userEvent.setup();
    mswServer.use(...mockBotApiMock());
    const { router } = renderApp(MAIN_PATH);
    await user.click(await screen.findByRole("button", OPEN_MENU));
    return { user, router, menu: await screen.findByRole("dialog", MENU) };
};

const expectClosedMenu = () => waitFor(() => expect(screen.queryByRole("dialog", MENU)).not.toBeInTheDocument());

describe("AccountPage on a phone", () => {
    beforeEach(() => setScreenWidth(PHONE_WIDTH));

    afterEach(() => setScreenWidth(COMPUTER_WIDTH));

    it("Should say the menu is closed until its button opens it", async () => {
        mswServer.use(...mockBotApiMock());

        renderApp(MAIN_PATH);

        expect(await screen.findByRole("button", OPEN_MENU)).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByRole("dialog", MENU)).not.toBeInTheDocument();
    });

    it("Should open the menu with the pages, the sign out and the account", async () => {
        const { menu } = await openMenu();

        expect(within(menu).getByRole("link", { name: "Trades" })).toBeInTheDocument();
        expect(within(menu).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
        expect(await within(menu).findByRole("button", { name: /Switch account/ })).toBeInTheDocument();
    });

    it("Should offer the pages as the main navigation", async () => {
        const { menu } = await openMenu();

        const navigation = within(menu).getByRole("navigation", { name: "Main" });

        expect(within(navigation).getByRole("link", { name: "Trades" })).toBeInTheDocument();
    });

    it("Should open the menu with the keyboard", async () => {
        const user = userEvent.setup();
        mswServer.use(...mockBotApiMock());
        renderApp(MAIN_PATH);
        (await screen.findByRole("button", OPEN_MENU)).focus();

        await user.keyboard("{Enter}");

        expect(await screen.findByRole("dialog", MENU)).toBeInTheDocument();
    });

    it("Should close the menu from its close button", async () => {
        const { user, menu } = await openMenu();

        await user.click(within(menu).getByRole("button", CLOSE_MENU));

        await expectClosedMenu();
    });

    it.each(["Trades", "Wanted items"])("Should close the menu when %s is chosen", async (name) => {
        const { user, menu } = await openMenu();

        await user.click(within(menu).getByRole("link", { name }));

        await expectClosedMenu();
        expect(await screen.findByRole("heading", { level: 1, name })).toBeInTheDocument();
    });

    it("Should close the menu when another account is chosen", async () => {
        const { user, router, menu } = await openMenu();
        await user.click(await within(menu).findByRole("button", { name: /Switch account/ }));

        await user.click(await screen.findByRole("menuitem", { name: /Sample alt/ }));

        await expectClosedMenu();
        expect(router.state.location.pathname).toBe("/accounts/9000004/wanted-items");
    });
});
