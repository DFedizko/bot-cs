import { BidAttempt } from "@/contexts/trading/bidding/domain/bid-attempt/bid-attempt";
import { RefusalVerdict } from "@/contexts/trading/bidding/domain/bid-attempt/refusal-verdict";

const ENOUGH_BALANCE = 10_000;
const BID = 454;
const NEXT_BID = 459;
const MAX_BID = 461;
const HIGH_BID = 900;

const refusal = (overrides: { nextBid?: number; maxBid?: number; availableBalance?: number } = {}) => ({
    nextBid: NEXT_BID,
    maxBid: MAX_BID,
    availableBalance: ENOUGH_BALANCE,
    ...overrides,
});
const attemptNumber = (number: number): BidAttempt =>
    Array.from({ length: number - 1 }).reduce<BidAttempt>(
        (attempt) => attempt.raiseTo(attempt.getBidValue() + 1),
        BidAttempt.first(BID),
    );

describe("BidAttempt", () => {
    it.each([
        ["StatTrak Glock-18 Water Elemental FT", 2417, 2441, 2483, RefusalVerdict.BID_AGAIN],
        ["M4A4 Tooth Fairy FT", 454, 459, 461, RefusalVerdict.BID_AGAIN],
        ["USP-S Sleeping Potion FT", 120, 121, 123, RefusalVerdict.BID_AGAIN],
        ["Glock-18 Candy Apple MW", 140, 141, 142, RefusalVerdict.BID_AGAIN],
        ["Glock-18 Nuclear Garden MW", 517, 522, 521, RefusalVerdict.ABOVE_MAX],
        ["Glock-18 Candy Apple MW (a counter-bid)", 140, 141, 140, RefusalVerdict.ABOVE_MAX],
    ])("Should decide the real refusal of %s", (_, bid, nextBid, maxBid, verdict) => {
        expect(BidAttempt.first(bid).judge(refusal({ nextBid, maxBid }))).toBe(verdict);
    });

    it("Should bid again when the next bid equals the max bid", () => {
        expect(BidAttempt.first(BID).judge(refusal({ maxBid: NEXT_BID }))).toBe(RefusalVerdict.BID_AGAIN);
    });

    it.each([BID, BID - 1])("Should stop when the next bid, %p, isn't higher than the refused one", (nextBid) => {
        expect(BidAttempt.first(BID).judge(refusal({ nextBid }))).toBe(RefusalVerdict.NOT_HIGHER);
    });

    it("Should stop when the bot has no max bid for the auction any more", () => {
        expect(BidAttempt.first(BID).judge(refusal({ maxBid: undefined }))).toBe(RefusalVerdict.AUCTION_OVER);
    });

    it("Should bid again with a balance equal to the next bid", () => {
        expect(BidAttempt.first(BID).judge(refusal({ availableBalance: NEXT_BID }))).toBe(RefusalVerdict.BID_AGAIN);
    });

    it("Should stop when the balance covers the refused bid but not the next one", () => {
        expect(BidAttempt.first(BID).judge(refusal({ availableBalance: BID }))).toBe(RefusalVerdict.UNAFFORDABLE);
    });

    it("Should compare the next bid with the last value it tried, not with the first", () => {
        const second = BidAttempt.first(BID).raiseTo(NEXT_BID);

        expect(second.judge(refusal())).toBe(RefusalVerdict.NOT_HIGHER);
    });

    it("Should bid again until the last attempt it may make", () => {
        const lastButOne = attemptNumber(BidAttempt.MAX_ATTEMPTS - 1);

        expect(lastButOne.judge(refusal({ nextBid: HIGH_BID, maxBid: ENOUGH_BALANCE }))).toBe(RefusalVerdict.BID_AGAIN);
    });

    it("Should stop after its last attempt, however high the max bid", () => {
        const last = attemptNumber(BidAttempt.MAX_ATTEMPTS);

        expect(last.judge(refusal({ nextBid: HIGH_BID, maxBid: ENOUGH_BALANCE }))).toBe(
            RefusalVerdict.TOO_MANY_ATTEMPTS,
        );
    });
});
