import { describe, expect, it } from "bun:test";
import { act, screen, waitFor, within } from "@testing-library/react";
import { createMockSession } from "@/shared/adapters/mock-bot-api/create-mock-session";
import {
    auctionEndedEntry,
    connectionEntry,
    decidedEntry,
    highestBidEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { HOUR, NOW, SECOND } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { FakeEventSource } from "@/features/auctions/__fakes__/fake-event-source";
import { cardNames, cardOf, renderAuctions } from "./__builders__/render-auctions";

const VULCAN = "AK-47 | Vulcan";
const LOST_BOT = "This page lost the bot";
const LOST_MARKETPLACE = "The bot lost the marketplace";
const matched = decidedEntry("approved");
const leading = highestBidEntry("leading", { highestBidCents: 19_240 });

const renderLeading = async () => {
    const page = await renderAuctions();
    page.present();
    page.tell(matched, leading);
    return page;
};

describe("AuctionsPage connection", () => {
    it("Should say the page lost the bot and keep the last known cards", async () => {
        const { latestSource, advance } = await renderLeading();

        act(() => latestSource().cut());
        advance(11.5 * SECOND);

        expect(cardNames()).toEqual([LOST_BOT, VULCAN]);
        expect(screen.getByRole("heading", { name: "Last known, 11 s ago" })).toBeVisible();
        expect(cardOf(VULCAN).getByText("Was leading")).toBeVisible();
        expect(cardOf(VULCAN).getByText("estimated")).toBeVisible();
        expect(screen.getByRole("status")).toHaveTextContent("The page lost the bot");
    });

    it("Should count the cards' age from the last time the bot was heard", async () => {
        const { latestSource, visibility, advance } = await renderLeading();

        act(() => visibility.show(false));
        advance(HOUR);
        act(() => visibility.show(true));
        const whileReturning = screen.getByText("Reconnecting, last seen 1 h ago");
        expect(whileReturning).toBeVisible();
        expect(cardNames()).toEqual([VULCAN]);
        expect(screen.queryByText(/connection to the marketplace/)).toBeNull();
        act(() => latestSource().cut());

        expect(screen.getByRole("heading", { name: "Last known, 1 h ago" })).toBeVisible();
    });

    it("Should keep saying what isn't known, and exact times, on the last known cards", async () => {
        const { present, tell, latestSource } = await renderAuctions();
        present();
        tell({ ...matched, endsAt: null }, auctionEndedEntry("won", { itemId: "700000002", itemName: "Won | Sample" }));

        act(() => latestSource().cut());

        expect(cardOf(VULCAN).getByText("end not given")).toBeVisible();
        expect(cardOf("Won | Sample").getByText("ended at")).toBeVisible();
        expect(screen.queryByText("estimated")).toBeNull();
    });

    it("Should say the bot lost the marketplace, in other words", async () => {
        const { tell } = await renderLeading();

        tell(connectionEntry("offline", { attempt: 3 }));

        expect(cardNames()).toEqual([LOST_MARKETPLACE, VULCAN]);
        expect(cardOf(LOST_MARKETPLACE).getByText("Trying again, attempt 3")).toBeVisible();
        expect(screen.getByRole("status")).toHaveTextContent(LOST_MARKETPLACE);
    });

    it("Should go on where it was, repeating nothing, after a cut", async () => {
        const { latestSource, tell, advance } = await renderLeading();
        const lines = () => within(screen.getByRole("log")).getAllByText(VULCAN).length;
        const before = lines();

        act(() => {
            latestSource().cut();
            latestSource().open();
            latestSource().send({ id: "run-1", name: matched.kind, data: matched });
            latestSource().send({ id: "run-2", name: leading.kind, data: leading });
        });
        advance(SECOND);
        expect(lines()).toBe(before);
        tell(auctionEndedEntry("won"));

        expect(lines()).toBe(before + 1);
        expect(cardOf(VULCAN).getByText("Won")).toBeVisible();
    });

    it("Should lead to the sign-in page once the session has ended", async () => {
        const session = createMockSession();
        const { sources, router, present } = await renderAuctions({ session });
        present();
        session.change("signed-out");

        act(() => sources[0].refuse());

        await waitFor(() => expect(router.state.location.pathname).toBe("/sign-in"));
        expect(sources).toHaveLength(1);
    });

    it("Should ignore a broken message and an unknown one", async () => {
        const { latestSource, advance } = await renderLeading();

        act(() => {
            latestSource().send({ id: "run-90", name: "won", data: { kind: "won", itemId: 5 } });
            latestSource().send({ id: "run-91", name: "teleported", data: { kind: "teleported" } });
        });
        advance(SECOND);

        expect(cardOf(VULCAN).getByText("Leading")).toBeVisible();
    });

    it("Should show the present, without replaying what was missed, when the tab comes back", async () => {
        const { sources, visibility, present, advance } = await renderLeading();
        const { skins } = foldActivity([matched, leading, highestBidEntry("outbid", { highestBidCents: 20_000 })]);

        act(() => visibility.show(false));
        expect(sources[0].readyState).toBe(FakeEventSource.CLOSED);
        advance(HOUR);
        act(() => visibility.show(true));
        present({ now: NOW + SECOND, skins });

        expect(sources).toHaveLength(2);
        expect(cardOf(VULCAN).getByText("highest bid, not ours")).toBeVisible();
        expect(cardOf(VULCAN).queryByText("Another bidder:", { exact: false })).toBeNull();
        expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });
});
