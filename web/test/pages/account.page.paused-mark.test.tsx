import { afterEach, describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "@/__builders__/render-app";
import { COMPUTER_WIDTH, PHONE_WIDTH, setScreenWidth } from "@/__builders__/set-screen-width";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { createMockBiddingPauses } from "@/shared/adapters/mock-bot-api/create-mock-bidding-pauses";
import { PAUSED, pauseButton, renderPausableAuctions } from "./__builders__/render-pausable-auctions";

const PAGES = ["dashboard", "wanted-items", "trades"];
const ACCOUNT_ID = "9000003";

const auctionsItem = () => {
    const pages = within(screen.getByRole("list", { name: "Bot" })).getAllByRole("listitem");
    return pages.find((item) => within(item).queryByRole("link", { name: "Auctions" }));
};

const openPage = async (page: string, paused = true) => {
    const biddingPauses = createMockBiddingPauses(paused ? { [ACCOUNT_ID]: PAUSED } : {});
    mswServer.use(...mockBotApiMock({ biddingPauses }));
    renderApp(`/accounts/${ACCOUNT_ID}/${page}`);
    await screen.findByRole("button", { name: /Switch account/ });
};

describe("AccountPage paused mark", () => {
    afterEach(() => setScreenWidth(COMPUTER_WIDTH));

    it.each(PAGES)("Should mark Auctions as paused in the menu of the %s page", async (page) => {
        await openPage(page);

        await waitFor(() => expect(auctionsItem()).toHaveTextContent("Paused"));
    });

    it("Should show no mark while bidding runs", async () => {
        await openPage("wanted-items", false);

        expect(auctionsItem()).not.toHaveTextContent("Paused");
    });

    it("Should follow a pause made on the auctions page", async () => {
        const { user } = await renderPausableAuctions();

        await user.click(await pauseButton());

        await waitFor(() => expect(auctionsItem()).toHaveTextContent("Paused"));
    });

    it("Should show the mark in the phone's menu", async () => {
        setScreenWidth(PHONE_WIDTH);
        const biddingPauses = createMockBiddingPauses({ [ACCOUNT_ID]: PAUSED });
        mswServer.use(...mockBotApiMock({ biddingPauses }));
        renderApp(`/accounts/${ACCOUNT_ID}/trades`);

        await userEvent.setup().click(await screen.findByRole("button", { name: "Open menu" }));

        await screen.findByRole("dialog", { name: "Menu" });
        await waitFor(() => expect(auctionsItem()).toHaveTextContent("Paused"));
    });
});
