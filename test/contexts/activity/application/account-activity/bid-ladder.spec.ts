import { BidLadder, type Bidder, type LadderBid } from "@/contexts/activity/application/account-activity/bid-ladder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const FIRST_BID = 100;
const SECOND_BID = 110;
const THIRD_BID = 120;
const TOTAL_NOT_TOLD = null;
const TOTAL_TOLD = 7;

const bidOf = (priceCents: number, by: Bidder = "other"): LadderBid => ({ priceCents, by, at: START_OF_TEST_MS });
const ladderOf = (...bids: LadderBid[]): BidLadder =>
    bids.reduce((ladder, bid) => ladder.add(bid, TOTAL_NOT_TOLD), BidLadder.EMPTY);

describe("BidLadder", () => {
    it("Should keep the bids in order, even when one arrives late", () => {
        const ladder = ladderOf(bidOf(FIRST_BID), bidOf(THIRD_BID), bidOf(SECOND_BID));

        expect(ladder.toPrimitives().bids).toEqual([bidOf(FIRST_BID), bidOf(SECOND_BID), bidOf(THIRD_BID)]);
    });

    it("Should keep a repeated bid once", () => {
        const ladder = ladderOf(bidOf(FIRST_BID), bidOf(FIRST_BID));

        expect(ladder.toPrimitives()).toEqual({ bids: [bidOf(FIRST_BID)], total: 1, ours: 0 });
    });

    it("Should drop the oldest bid when there are too many, and still count it", () => {
        const everyBid = Array.from({ length: BidLadder.LIMIT + 1 }, (_, index) => bidOf(FIRST_BID + index));

        const { bids, total } = ladderOf(...everyBid).toPrimitives();

        expect(bids).toEqual(everyBid.slice(1));
        expect(total).toBe(everyBid.length);
    });

    it("Should count how many bids were ours", () => {
        const ladder = ladderOf(bidOf(FIRST_BID, "us"), bidOf(SECOND_BID));

        expect(ladder.toPrimitives().ours).toBe(1);
    });

    it("Should trust the marketplace's number of bids when it knows more", () => {
        const ladder = BidLadder.EMPTY.add(bidOf(FIRST_BID), TOTAL_TOLD);

        expect(ladder.toPrimitives().total).toBe(TOTAL_TOLD);
    });

    it("Should know the highest bid, whatever the order they arrive in", () => {
        const ladder = ladderOf(bidOf(THIRD_BID, "us"), bidOf(SECOND_BID));

        expect(ladder.highest()).toEqual(bidOf(THIRD_BID, "us"));
    });
});
