import { BotAttempt } from "@/contexts/trade-records/domain/trade-record/bot-attempt";

const BID_CENTS = 3647;
const OTHER_CENTS = 3720;

describe("BotAttempt", () => {
    it("Should win at the price of its own bid", () => {
        const attempt = BotAttempt.bid(BID_CENTS);

        expect(attempt.wins(BID_CENTS)).toBe(true);
    });

    it("Should not win at a price it never bid", () => {
        const attempt = BotAttempt.bid(BID_CENTS);

        expect(attempt.wins(OTHER_CENTS)).toBe(false);
    });

    it("Should win any price as a withdrawal at the fixed price", () => {
        const attempt = BotAttempt.withdrawal();

        expect(attempt.wins(OTHER_CENTS)).toBe(true);
    });

    it("Should rebuild a bid from its stored cents", () => {
        const attempt = BotAttempt.of(BID_CENTS);

        expect(attempt.equals(BotAttempt.bid(BID_CENTS))).toBe(true);
    });

    it("Should rebuild a withdrawal from stored cents that hold no bid", () => {
        const attempt = BotAttempt.of(null);

        expect(attempt.equals(BotAttempt.withdrawal())).toBe(true);
    });
});
