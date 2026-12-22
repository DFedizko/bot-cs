import { BidsInFlight } from "@/contexts/trading/bidding/application/bids-in-flight";

const AUCTION_ID = 11204;
const BID = 454;
const HIGHER_BID = 459;

const rival = (value: number) => ({ auctionId: AUCTION_ID, accountId: 1, bidderId: 777, value, endsAt: 0 });

describe("BidsInFlight", () => {
    it("Shouldn't hold a rival of an auction without a bid on its way", () => {
        expect(new BidsInFlight().hold(rival(BID))).toBe(false);
    });

    it("Should hand over the highest rival once the bid lands", () => {
        const inFlight = new BidsInFlight();
        inFlight.send(AUCTION_ID, BID);
        inFlight.hold(rival(HIGHER_BID));
        inFlight.hold(rival(BID));

        expect(inFlight.land(AUCTION_ID)).toEqual(rival(HIGHER_BID));
    });

    it("Should hold but forget a rival below the bid on its way", () => {
        const inFlight = new BidsInFlight();
        inFlight.send(AUCTION_ID, HIGHER_BID);

        expect([inFlight.hold(rival(BID)), inFlight.land(AUCTION_ID)]).toEqual([true, undefined]);
    });

    it("Should forget a rival the next try beats", () => {
        const inFlight = new BidsInFlight();
        inFlight.send(AUCTION_ID, BID);
        inFlight.hold(rival(BID));

        inFlight.send(AUCTION_ID, HIGHER_BID);

        expect(inFlight.land(AUCTION_ID)).toBeUndefined();
    });

    it("Shouldn't hold rivals once the bid landed", () => {
        const inFlight = new BidsInFlight();
        inFlight.send(AUCTION_ID, BID);
        inFlight.land(AUCTION_ID);

        expect(inFlight.hold(rival(HIGHER_BID))).toBe(false);
    });
});
