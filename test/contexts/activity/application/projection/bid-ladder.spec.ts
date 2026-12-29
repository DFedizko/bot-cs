import {
    addBid,
    EMPTY_LADDER,
    LADDER_LIMIT,
    type Bidder,
    type LadderBid,
} from "@/contexts/activity/application/projection/bid-ladder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const FIRST_BID = 100;
const SECOND_BID = 110;
const THIRD_BID = 120;
const TOTAL_NOT_TOLD = null;
const TOTAL_TOLD = 7;

const bidOf = (priceCents: number, by: Bidder = "other"): LadderBid => ({ priceCents, by, at: START_OF_TEST_MS });
const ladderOf = (...bids: LadderBid[]) =>
    bids.reduce((ladder, bid) => addBid(ladder, bid, TOTAL_NOT_TOLD), EMPTY_LADDER);

describe("Bid ladder", () => {
    it("Should keep the bids in order, even when one arrives late", () => {
        const { bids } = ladderOf(bidOf(FIRST_BID), bidOf(THIRD_BID), bidOf(SECOND_BID));

        expect(bids).toEqual([bidOf(FIRST_BID), bidOf(SECOND_BID), bidOf(THIRD_BID)]);
    });

    it("Should keep a repeated bid once", () => {
        const ladder = ladderOf(bidOf(FIRST_BID), bidOf(FIRST_BID));

        expect(ladder).toEqual({ bids: [bidOf(FIRST_BID)], total: 1, ours: 0 });
    });

    it("Should drop the oldest bid when there are too many, and still count it", () => {
        const everyBid = Array.from({ length: LADDER_LIMIT + 1 }, (_, index) => bidOf(FIRST_BID + index));

        const { bids, total } = ladderOf(...everyBid);

        expect(bids).toEqual(everyBid.slice(1));
        expect(total).toBe(everyBid.length);
    });

    it("Should count how many bids were ours", () => {
        const { ours } = ladderOf(bidOf(FIRST_BID, "us"), bidOf(SECOND_BID));

        expect(ours).toBe(1);
    });

    it("Should trust the marketplace's number of bids when it knows more", () => {
        const { total } = addBid(EMPTY_LADDER, bidOf(FIRST_BID), TOTAL_TOLD);

        expect(total).toBe(TOTAL_TOLD);
    });
});
