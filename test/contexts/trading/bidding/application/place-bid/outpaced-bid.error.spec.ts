import { OutpacedBidError } from "@/contexts/trading/bidding/application/place-bid/outpaced-bid.error";

const REASON = "someone bid first";
const ANSWER = { latencyMs: 87, status: 400, responseBody: { success: false } };
const refusal = () => new OutpacedBidError({ auctionId: 11204, bidValue: 454, nextBid: 459, reason: REASON });

describe("OutpacedBidError", () => {
    it("Should carry the answer it got, with the same next bid and cause", () => {
        const answered = refusal().withAnswer(ANSWER);

        expect([answered.answer, answered.nextBid, answered.message]).toEqual([ANSWER, 459, refusal().message]);
    });

    it("Should leave the answer out of the fields a logger copies", () => {
        const answered = refusal().withAnswer(ANSWER);

        expect(JSON.stringify(answered)).not.toContain("responseBody");
    });
});
