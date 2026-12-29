import {
    translateAuctionChanged,
    translateBidAnswered,
    translateItemJudged,
} from "@/contexts/activity/application/translate-event/bidding.translators";
import { AuctionChangedEvent } from "@/contexts/shared-kernel/events/auction-changed.event";
import { BidAnsweredEvent, type BidAnsweredPayload } from "@/contexts/shared-kernel/events/bid-answered.event";
import { ItemJudgedEvent, type ItemJudgedPayload } from "@/contexts/shared-kernel/events/item-judged.event";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import {
    ACCOUNT_ID,
    AVAILABLE,
    ENDS_AT,
    ITEM_NAME,
    MAX_CENTS,
    OPENING_PRICE,
    RIVAL_BID,
} from "../__builders__/entries.builder";

const LOT_ID = 9001;
const OVER_MAX = 50;
const LOT = { accountId: ACCOUNT_ID, itemId: LOT_ID, at: START_OF_TEST_MS };

const judged = (priceCents: number): ItemJudgedEvent => {
    const payload: ItemJudgedPayload = {
        ...LOT,
        verdict: "rejected",
        itemName: ITEM_NAME,
        priceCents,
        recommendedPriceCents: null,
        maxCents: MAX_CENTS,
        rule: { type: "value", value: MAX_CENTS },
        isAuction: true,
        endsAt: ENDS_AT,
        details: null,
        seller: null,
    };
    return new ItemJudgedEvent(payload);
};
const answered = (overrides: Partial<BidAnsweredPayload>): BidAnsweredEvent =>
    new BidAnsweredEvent({
        ...LOT,
        outcome: "placed",
        priceCents: OPENING_PRICE,
        isCounterBid: false,
        respondedInMs: null,
        refusal: null,
        availableCents: null,
        endsAt: ENDS_AT,
        ...overrides,
    });

describe("Bidding translators", () => {
    it("Should tell by how much a price passed our maximum", () => {
        const { entry } = translateItemJudged(judged(MAX_CENTS + OVER_MAX));

        expect(entry).toMatchObject({ kind: "rejected", overMaxCents: OVER_MAX });
    });

    it("Should tell nothing over the maximum for a price below it", () => {
        const { entry } = translateItemJudged(judged(OPENING_PRICE));

        expect(entry).toMatchObject({ overMaxCents: 0 });
    });

    it("Should tell why a bid was refused and the balance there was", () => {
        const refusal = { outcome: "refused", refusal: "low_balance", availableCents: AVAILABLE } as const;

        const { entry } = translateBidAnswered(answered(refusal));

        expect(entry).toMatchObject({ kind: "bid_refused", reason: "low_balance", availableCents: AVAILABLE });
    });

    it("Should tell a bid the marketplace never answered", () => {
        const { entry } = translateBidAnswered(answered({ outcome: "unanswered" }));

        expect(entry).toMatchObject({ kind: "bid_refused", reason: "no_answer" });
    });

    it.each([
        ["leading", "us"],
        ["outbid", "other"],
    ] as const)("Should tell %s when the leader is %s", (kind, leader) => {
        const change = { itemName: null, maxCents: MAX_CENTS, highestBidCents: RIVAL_BID, numberOfBids: 2 };

        const { entry } = translateAuctionChanged(
            new AuctionChangedEvent({ ...LOT, ...change, leader, endsAt: ENDS_AT }),
        );

        expect(entry).toMatchObject({ kind, itemId: String(LOT_ID), highestBidCents: RIVAL_BID });
    });
});
