import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import {
    AVAILABLE,
    COUNTER_BID,
    decided,
    ended,
    ENDS_AT,
    highest,
    ITEM_ID,
    LATER,
    MAX_CENTS,
    OPENING_PRICE,
    placed,
    refused,
    RIVAL_BID,
    SECOND,
} from "../__builders__/entries.builder";
import { stateAfter } from "../__builders__/state.builder";

const OPEN_CARDS_LIMIT = 100;
const FINISHED_LIMIT = 30;
const RESPONSE_MS = 140;

const manyItems = (count: number): string[] => Array.from({ length: count }, (_, index) => `item-${index}`);

describe("Applying what happens in an auction", () => {
    describe("Deciding", () => {
        it("Should open a card with what is known of an approved item", () => {
            const { skins } = stateAfter(decided());

            expect(skins).toMatchObject([
                {
                    itemId: ITEM_ID,
                    stage: "bidding",
                    openingPriceCents: OPENING_PRICE,
                    maxCents: MAX_CENTS,
                    rule: { type: "value", value: MAX_CENTS },
                    firstSeenAt: START_OF_TEST_MS,
                    endsAt: ENDS_AT,
                    highestBid: null,
                    respondedInMs: null,
                },
            ]);
        });

        it.each(["rejected", "skipped"] as const)("Should open no card for a %s item", (kind) => {
            const { skins } = stateAfter(decided({ kind }));

            expect(skins).toEqual([]);
        });

        it("Should remember when the last item matched", () => {
            const { lastMatchAt } = stateAfter(decided(), decided({ kind: "rejected", at: LATER }));

            expect(lastMatchAt).toBe(START_OF_TEST_MS);
        });

        it("Should keep a limited number of cards", () => {
            const approvals = manyItems(OPEN_CARDS_LIMIT + 1).map((itemId) => decided({ itemId }));

            const { skins } = stateAfter(...approvals);

            expect(skins).toHaveLength(OPEN_CARDS_LIMIT);
        });
    });

    describe("Bidding", () => {
        it("Should follow the bids of both sides", () => {
            const { skins } = stateAfter(
                decided(),
                placed(OPENING_PRICE),
                highest("outbid", RIVAL_BID, { at: LATER }),
                placed(COUNTER_BID, { at: LATER, respondedInMs: RESPONSE_MS }),
            );

            expect(skins).toMatchObject([
                {
                    step: "bid_placed",
                    highestBid: { priceCents: COUNTER_BID, by: "us" },
                    ladder: { total: 3, ours: 2 },
                    respondedInMs: RESPONSE_MS,
                },
            ]);
        });

        it("Should keep the highest bid when an older one arrives late", () => {
            const { skins } = stateAfter(
                decided(),
                highest("leading", COUNTER_BID, { at: LATER }),
                highest("outbid", RIVAL_BID),
            );

            expect(skins).toMatchObject([{ step: "leading", highestBid: { priceCents: COUNTER_BID, by: "us" } }]);
        });

        it.each([
            ["leading", highest("leading", OPENING_PRICE)],
            ["outbid", highest("outbid", RIVAL_BID)],
        ] as const)("Should still say %s when the answer to our bid comes after it", (step, known) => {
            const { skins } = stateAfter(decided(), known, placed(OPENING_PRICE, { at: LATER }));

            expect(skins).toMatchObject([{ step }]);
        });

        it("Should follow an end time that moves", () => {
            const movedEnd = ENDS_AT + 10 * SECOND;

            const { skins } = stateAfter(decided(), highest("outbid", RIVAL_BID, { endsAt: movedEnd }));

            expect(skins).toMatchObject([{ endsAt: movedEnd }]);
        });

        it("Should show why our bid was refused", () => {
            const { skins } = stateAfter(decided(), refused());

            expect(skins).toMatchObject([
                { refusal: { reason: "low_balance", priceCents: OPENING_PRICE, availableCents: AVAILABLE } },
            ]);
        });

        it("Should forget the refusal once a bid is placed", () => {
            const { skins } = stateAfter(decided(), refused(), placed(OPENING_PRICE));

            expect(skins).toMatchObject([{ refusal: null }]);
        });

        it("Should open a card for an auction resumed after a restart", () => {
            const { skins } = stateAfter(highest("leading", RIVAL_BID));

            expect(skins).toMatchObject([{ maxCents: MAX_CENTS, openingPriceCents: null, rule: null, seller: null }]);
        });
    });

    describe("Ending", () => {
        it.each(["lost", "left", "not_joined"] as const)("Should finish an auction that ended as %s", (kind) => {
            const { skins, finished } = stateAfter(decided(), ended(kind));

            expect(skins).toEqual([]);
            expect(finished).toMatchObject([{ itemId: ITEM_ID, result: kind }]);
        });

        it("Should keep a won item in progress", () => {
            const { skins } = stateAfter(decided(), ended("won"));

            expect(skins).toMatchObject([{ stage: "receiving", step: "won" }]);
        });

        it("Should not open a finished item again when a bid arrives late", () => {
            const { skins } = stateAfter(decided(), ended("lost"), highest("outbid", RIVAL_BID));

            expect(skins).toEqual([]);
        });

        it("Should keep a limited number of finished skins", () => {
            const losses = manyItems(FINISHED_LIMIT + 1).map((itemId) => ended("lost", { itemId }));

            const { finished } = stateAfter(...losses);

            expect(finished).toHaveLength(FINISHED_LIMIT);
        });
    });
});
