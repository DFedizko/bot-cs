import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { mockWantedItemBuilder } from "@/shared/adapters/mock-bot-api/__builders__/mock-wanted-item.builder";
import { captureBodies } from "./__builders__/capture-bodies";
import { openAddDialog } from "./__builders__/open-add-dialog";
import { openEditDialog } from "./__builders__/open-edit-dialog";
import { WANTED_ITEMS_PATH } from "./__builders__/render-wanted-items";

const ACCOUNT_ID = "9000003";
const ASIIMOV = "AWP | Asiimov (Factory New)";
const VANILLA_KARAMBIT = "★ Karambit";
const ASIIMOV_ITEM = mockWantedItemBuilder({ name: ASIIMOV, maxFor: { type: "value", value: 19400 } });
const CURRENCY = { name: /Currency/ };
const ADD_BUTTON = { name: "Add wanted item" };
const MAX_VALUE = { name: /^Max value/ };
const COIN_FILE = "csgoempire-coin";

const renderPage = async () => {
    mswServer.use(...mockBotApiMock({ wantedItems: { [ACCOUNT_ID]: [ASIIMOV_ITEM] } }));
    renderApp(WANTED_ITEMS_PATH);
    return screen.findByRole("article", { name: ASIIMOV });
};

const chooseCurrency = async (user: UserEvent, name: string) => {
    await user.click(screen.getByRole("combobox", CURRENCY));
    await user.click(await screen.findByRole("option", { name }));
};

const findCoins = (element: HTMLElement) =>
    within(element)
        .queryAllByRole("presentation", { hidden: true })
        .filter((image) => image.getAttribute("src")?.includes(COIN_FILE));

const listedCurrencies = (gets: Array<{ path: string; query: string }>) =>
    gets
        .filter(({ path }) => path.endsWith("/wanted-items"))
        .map(({ query }) => new URLSearchParams(query).get("currency"));

const captureGets = () => {
    const gets: Array<{ path: string; query: string }> = [];
    mswServer.events.on("request:start", ({ request }) => {
        if (request.method !== "GET") return;
        const url = new URL(request.url);
        gets.push({ path: url.pathname, query: url.search });
    });
    return gets;
};

describe("WantedItemsPage currency", () => {
    afterEach(() => mswServer.events.removeAllListeners());

    it("Should show amounts in coins at first", async () => {
        const card = await renderPage();

        expect(screen.getByRole("combobox", CURRENCY)).toHaveTextContent("COIN");
        expect(card).toHaveTextContent("194.00");
    });

    it("Should show CSGOEmpire's coin beside every amount in coins", async () => {
        const card = await renderPage();

        const accountChip = screen.getByRole("button", { name: /Switch account/ });

        expect(findCoins(card)).toHaveLength(1);
        expect(findCoins(accountChip)).toHaveLength(1);
        expect(accountChip).toHaveTextContent("12,480.36");
    });

    it("Should show no coin beside an amount in another currency", async () => {
        const user = userEvent.setup();
        await renderPage();

        await chooseCurrency(user, "US dollars ($)");

        await waitFor(() => expect(screen.getByRole("article", { name: ASIIMOV })).toHaveTextContent("$119.17"));
        expect(findCoins(screen.getByRole("article", { name: ASIIMOV }))).toHaveLength(0);
    });

    it("Should show every amount in the chosen currency", async () => {
        const user = userEvent.setup();
        await renderPage();

        await chooseCurrency(user, "US dollars ($)");

        await waitFor(() => expect(screen.getByRole("article", { name: ASIIMOV })).toHaveTextContent("$119.17"));
        expect(screen.getByRole("button", { name: /Switch account/ })).toHaveTextContent("$7,666.45");
    });

    it("Should ask the bot for the chosen currency", async () => {
        const user = userEvent.setup();
        await renderPage();
        const gets = captureGets();

        await chooseCurrency(user, "Euros (€)");

        await waitFor(() => expect(listedCurrencies(gets)).toContain("EUR"));
    });

    it("Should add a max value typed in the chosen currency", async () => {
        const user = userEvent.setup();
        await renderPage();
        await chooseCurrency(user, "US dollars ($)");
        const posts = captureBodies("POST");
        const dialog = await openAddDialog(user, "★ karambit", VANILLA_KARAMBIT);
        await user.click(within(dialog).getByRole("radio", { name: "Fixed value" }));
        await user.type(within(dialog).getByRole("textbox", MAX_VALUE), "1000");

        await user.click(within(dialog).getByRole("button", ADD_BUTTON));

        await waitFor(() =>
            expect(posts.at(0)?.body).toMatchObject({ maxFor: { type: "value", value: 1000, currency: "USD" } }),
        );
    });

    it.each([
        ["British pounds (£)", "£", "British pounds"],
        ["Euros (€)", "€", "Euros"],
        ["US dollars ($)", "$", "US dollars"],
    ])("Should show the %s symbol before the max value", async (choice, symbol, name) => {
        const user = userEvent.setup();
        await renderPage();
        await chooseCurrency(user, choice);

        const dialog = await openAddDialog(user, "★ karambit", VANILLA_KARAMBIT);
        await user.click(within(dialog).getByRole("radio", { name: "Fixed value" }));

        expect(within(dialog).getByText(symbol)).toBeInTheDocument();
        expect(within(dialog).getByRole("textbox", MAX_VALUE)).toHaveAccessibleName(`Max value ${name}`);
    });

    it("Should prefill the max value in the chosen currency", async () => {
        const user = userEvent.setup();
        await renderPage();
        await chooseCurrency(user, "US dollars ($)");
        await waitFor(() => expect(screen.getByRole("article", { name: ASIIMOV })).toHaveTextContent("$119.17"));

        const dialog = await openEditDialog(user, ASIIMOV);

        expect(within(dialog).getByRole("textbox", MAX_VALUE)).toHaveValue("119.17");
    });

    it("Should send an edited max value in the chosen currency", async () => {
        const user = userEvent.setup();
        await renderPage();
        await chooseCurrency(user, "US dollars ($)");
        await waitFor(() => expect(screen.getByRole("article", { name: ASIIMOV })).toHaveTextContent("$119.17"));
        const patches = captureBodies("PATCH");
        const dialog = await openEditDialog(user, ASIIMOV);
        await user.clear(within(dialog).getByRole("textbox", MAX_VALUE));
        await user.type(within(dialog).getByRole("textbox", MAX_VALUE), "15000");

        await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

        await waitFor(() =>
            expect(patches.at(0)?.body).toEqual({ maxFor: { type: "value", value: 15000, currency: "USD" } }),
        );
    });
});
