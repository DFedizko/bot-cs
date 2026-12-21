import { BotAttempt, BotAttemptKind } from "@/contexts/trade-records/domain/trade-record/bot-attempt";

const BID_CENTS = 3647;
const OTHER_CENTS = 3720;
const NO_VALUE = null;

describe("BotAttempt", () => {
    it("Should win at the price of its own bid", () => {
        const attempt = BotAttempt.bid(BID_CENTS);

        expect(attempt.wins(BID_CENTS)).toBe(true);
    });

    it("Should not win at a price it never bid", () => {
        const attempt = BotAttempt.bid(BID_CENTS);

        expect(attempt.wins(OTHER_CENTS)).toBe(false);
    });

    it("Should win as a withdrawal whatever the purchase price", () => {
        const attempt = BotAttempt.withdrawal(BID_CENTS);

        expect(attempt.wins(OTHER_CENTS)).toBe(true);
    });

    it("Should never win as an attempt whose bid is unknown", () => {
        const attempt = BotAttempt.unknown();

        expect(attempt.wins(OTHER_CENTS)).toBe(false);
    });

    it("Should rebuild a bid from its stored kind and cents", () => {
        const attempt = BotAttempt.of(BotAttemptKind.BID, BID_CENTS);

        expect(attempt.equals(BotAttempt.bid(BID_CENTS))).toBe(true);
    });

    it("Should rebuild an attempt of an unknown kind as unknown", () => {
        const attempt = BotAttempt.of(BotAttemptKind.UNKNOWN, NO_VALUE);

        expect(attempt.equals(BotAttempt.unknown())).toBe(true);
    });
});
