import type { ActivityEntry } from "@/contexts/activity/application/activity-entry";
import { EMPTY_STATE } from "@/contexts/activity/application/projection/activity-state";
import { applyEntry } from "@/contexts/activity/application/projection/apply-entry";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ACCOUNT_ID, decided, ended, ENDS_AT, highest, ITEM_ID, placed, trade } from "../__builders__/entries.builder";

const MINUTE = 60_000;
const LATER = START_OF_TEST_MS + 1_000;

const after = (...entries: ActivityEntry[]) => entries.reduce(applyEntry, EMPTY_STATE);
const seen = (count: number, at = START_OF_TEST_MS): ActivityEntry => ({
    kind: "seen",
    accountId: ACCOUNT_ID,
    at,
    count,
    latestName: "An item",
});

describe("applyEntry", () => {
    it("Should open a card with what is known of an approved item", () => {
        const [skin] = after(decided()).skins;

        expect(skin).toMatchObject({
            itemId: ITEM_ID,
            stage: "bidding",
            openingPriceCents: 1_000,
            recommendedPriceCents: 1_050,
            maxCents: 1_300,
            rule: { type: "value", value: 1_300 },
            firstSeenAt: START_OF_TEST_MS,
            endsAt: ENDS_AT,
            highestBid: null,
            respondedInMs: null,
        });
    });

    it("Should open no card for an item the bot didn't want", () => {
        expect(after(decided({ kind: "rejected" }), decided({ kind: "skipped" })).skins).toEqual([]);
    });

    it("Should follow the bids of both sides", () => {
        const [skin] = after(
            decided(),
            placed(1_000),
            highest("outbid", 1_010, { at: LATER, numberOfBids: 2 }),
            placed(1_020, { at: LATER, isCounterBid: true, respondedInMs: 140 }),
        ).skins;

        expect(skin).toMatchObject({
            step: "bid_placed",
            highestBid: { priceCents: 1_020, by: "us" },
            ladder: { total: 3, ours: 2 },
            respondedInMs: 140,
        });
    });

    it("Should keep the highest bid when an older one arrives late", () => {
        const [skin] = after(decided(), highest("leading", 1_020, { at: LATER }), highest("outbid", 1_010)).skins;

        expect(skin).toMatchObject({ step: "leading", highestBid: { priceCents: 1_020, by: "us" } });
    });

    it("Should follow an end time that moves", () => {
        const [skin] = after(decided(), highest("outbid", 1_010, { endsAt: ENDS_AT + 10_000 })).skins;

        expect(skin?.endsAt).toBe(ENDS_AT + 10_000);
    });

    it("Should show why the last bid was refused until one is placed", () => {
        const refused: ActivityEntry = {
            ...placed(1_000),
            kind: "bid_refused",
            reason: "low_balance",
            availableCents: 5,
        };

        const refusals = [after(decided(), refused), after(decided(), refused, placed(1_000))];

        expect(refusals.map(({ skins: [skin] }) => skin?.refusal)).toEqual([
            { reason: "low_balance", priceCents: 1_000, availableCents: 5 },
            null,
        ]);
    });

    it("Should open a card for an auction resumed after a restart", () => {
        const [skin] = after(highest("leading", 1_010)).skins;

        expect(skin).toMatchObject({ maxCents: 1_300, openingPriceCents: null, rule: null, seller: null });
    });

    it.each(["lost", "left", "not_joined"] as const)("Should finish an auction that ended as %s", (kind) => {
        const state = after(decided(), ended(kind));

        expect(state.skins).toEqual([]);
        expect(state.finished).toMatchObject([{ itemId: ITEM_ID, result: kind, priceCents: 1_010 }]);
    });

    it("Should keep a won item until it is received", () => {
        const won = after(decided(), ended("won"), trade("awaiting_offer", { at: START_OF_TEST_MS - 1 }));
        const received = [trade("offer_accepted"), trade("received")].reduce<typeof won>(applyEntry, won);

        expect(won.skins).toMatchObject([{ stage: "receiving", step: "awaiting_offer" }]);
        expect(received).toMatchObject({ skins: [], finished: [{ result: "received" }] });
    });

    it("Should not go back when an older step arrives late", () => {
        const state = after(decided(), ended("won"), trade("offer_accepted"), ended("won"), highest("outbid", 1_010));

        expect(state.skins).toMatchObject([{ stage: "receiving", step: "offer_accepted" }]);
    });

    it("Should not open a finished item again when a bid arrives late", () => {
        const state = after(decided(), ended("lost"), highest("outbid", 1_010));

        expect(state.skins).toEqual([]);
    });

    it("Should believe a purchase over an auction it called lost", () => {
        const state = after(decided(), ended("lost"), trade("awaiting_offer"));

        expect(state).toMatchObject({ skins: [{ stage: "receiving" }], finished: [], outcomes: [{ result: "won" }] });
    });

    it("Should follow a sale until the money arrives", () => {
        const held = after(
            trade("listed"),
            trade("buyer_found"),
            trade("sale_accepted"),
            trade("held", { until: LATER }),
        );
        const credited = applyEntry(held, trade("credited", { priceCents: 1_500, profitCents: 490 }));

        expect(held.skins).toMatchObject([{ stage: "selling", step: "held", until: LATER }]);
        expect(credited.finished).toMatchObject([{ result: "credited", priceCents: 1_500, profitCents: 490 }]);
        expect(credited.outcomes).toMatchObject([{ result: "sold" }]);
    });

    it("Should follow a listing that goes back on sale after a buyer gave up", () => {
        const back = after(
            trade("listed"),
            trade("buyer_found"),
            trade("sale_offer_cancelled"),
            trade("listed", { at: LATER }),
        );
        const again = applyEntry(back, trade("buyer_found", { at: LATER + 1 }));

        expect([back.skins[0]?.step, again.skins[0]?.step]).toEqual(["listed", "buyer_found"]);
    });

    it("Should open the card of a cancelled listing again when it is listed later", () => {
        const state = after(trade("listing_cancelled"), trade("listed", { at: LATER }));

        expect(state).toMatchObject({ skins: [{ step: "listed" }], finished: [] });
    });

    it("Should drop an auction whose end was never told", () => {
        const state = after(decided(), seen(1, ENDS_AT + 11 * MINUTE));

        expect(state.skins).toEqual([]);
    });

    it("Should stay at the hold when the accepted offer is told late", () => {
        const state = after(trade("listed"), trade("held"), trade("sale_accepted", { at: LATER }));

        expect(state.skins).toMatchObject([{ step: "held" }]);
    });

    it("Should learn what a direct purchase looks like when the decision is told after it", () => {
        const state = after(
            trade("bought", { at: LATER, itemName: null }),
            decided({ isAuction: false, endsAt: null }),
        );

        expect(state.skins).toMatchObject([
            { stage: "receiving", step: "bought", maxCents: 1_300, firstSeenAt: START_OF_TEST_MS },
        ]);
    });

    it.each([
        ["leading", highest("leading", 1_000)],
        ["outbid", highest("outbid", 1_010)],
    ] as const)("Should keep saying %s when the answer to our bid comes after it", (step, known) => {
        const state = after(decided(), known, placed(1_000, { at: LATER }));

        expect(state.skins).toMatchObject([{ step }]);
    });

    it("Should count an item once, whatever tells that it was won", () => {
        const state = after(decided(), ended("won"), trade("awaiting_offer"), trade("received"));

        expect(state.outcomes).toMatchObject([{ itemId: ITEM_ID, result: "won" }]);
    });

    it("Should forget an item bought directly that never became a purchase", () => {
        const direct = decided({ isAuction: false, endsAt: null });

        expect(after(direct).skins).toHaveLength(1);
        expect(after(direct, seen(1, START_OF_TEST_MS + 2 * MINUTE)).skins).toEqual([]);
        expect(after(direct, trade("bought"), seen(1, START_OF_TEST_MS + 2 * MINUTE)).skins).toHaveLength(1);
    });

    it("Should count the checked items by minute, for one hour", () => {
        const state = after(seen(40), seen(5), decided({ kind: "rejected" }), seen(7, START_OF_TEST_MS + 61 * MINUTE));

        expect(after(seen(40), seen(5)).checked).toMatchObject([{ count: 45 }]);
        expect(state.checked).toMatchObject([{ count: 7 }]);
    });

    it("Should remember when the last match was", () => {
        expect(after(decided({ at: LATER }), decided({ kind: "rejected", at: LATER + 1 })).lastMatchAt).toBe(LATER);
    });

    it("Should keep since when the connection is lost while it tries again", () => {
        const change = { accountId: ACCOUNT_ID, kind: "offline" } as const;

        const state = after({ ...change, at: 1_000, attempt: null }, { ...change, at: 5_000, attempt: 2 });

        expect(state.connection).toEqual({ isConnected: false, since: 1_000, attempt: 2 });
    });

    it("Should keep a limited number of cards and finished skins", () => {
        const items = Array.from({ length: 150 }, (_, index) => `item-${index}`);
        const open = after(...items.map((itemId) => decided({ itemId })));
        const over = after(...items.map((itemId) => ended("lost", { itemId })));

        expect([open.skins.length, over.finished.length]).toEqual([100, 30]);
    });
});
