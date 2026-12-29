import { addBid, EMPTY_LADDER, LADDER_LIMIT, type Bidder } from "@/contexts/activity/application/projection/bid-ladder";

const bid = (priceCents: number, by: Bidder = "other") => ({ priceCents, by, at: priceCents });
const ladderOf = (...prices: number[]) =>
    prices.reduce((ladder, price) => addBid(ladder, bid(price), null), EMPTY_LADDER);
const pricesOf = ({ bids }: ReturnType<typeof ladderOf>) => bids.map(({ priceCents }) => priceCents);

describe("Bid ladder", () => {
    it("Should keep the bids in order, even when one arrives late", () => {
        expect(pricesOf(ladderOf(100, 120, 110))).toEqual([100, 110, 120]);
    });

    it("Should keep a repeated bid once", () => {
        expect(ladderOf(100, 100)).toMatchObject({ total: 1, bids: [{ priceCents: 100 }] });
    });

    it("Should keep only the latest bids and still count them all", () => {
        const ladder = ladderOf(...Array.from({ length: LADDER_LIMIT + 5 }, (_, index) => index + 1));

        expect([pricesOf(ladder).length, pricesOf(ladder)[0], ladder.total]).toEqual([
            LADDER_LIMIT,
            6,
            LADDER_LIMIT + 5,
        ]);
    });

    it("Should count how many bids were ours", () => {
        const ladder = addBid(addBid(EMPTY_LADDER, bid(100, "us"), null), bid(110), null);

        expect(ladder).toMatchObject({ total: 2, ours: 1 });
    });

    it("Should trust the marketplace's number of bids when it knows more", () => {
        expect(addBid(EMPTY_LADDER, bid(100), 7).total).toBe(7);
    });
});
