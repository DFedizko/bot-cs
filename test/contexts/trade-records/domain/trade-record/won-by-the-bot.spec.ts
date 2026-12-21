import { BotAttempt } from "@/contexts/trade-records/domain/trade-record/bot-attempt";
import { WonByTheBot } from "@/contexts/trade-records/domain/trade-record/won-by-the-bot";

const FIRST_BID = 3647;
const COUNTER_BID = 3684;
const PERSON_WINNING_BID = 3720;
const FIXED_PRICE = 1250;

describe("WonByTheBot", () => {
    it("Should hold a purchase won at one of the bot's bids", () => {
        const rule = new WonByTheBot([BotAttempt.bid(FIRST_BID), BotAttempt.bid(COUNTER_BID)]);

        expect(rule.isSatisfiedBy(COUNTER_BID)).toBe(true);
    });

    it("Should not hold a purchase the person won by outbidding the bot", () => {
        const rule = new WonByTheBot([BotAttempt.bid(FIRST_BID)]);

        expect(rule.isSatisfiedBy(PERSON_WINNING_BID)).toBe(false);
    });

    it("Should not hold a purchase the bot never bid on", () => {
        const rule = new WonByTheBot([]);

        expect(rule.isSatisfiedBy(PERSON_WINNING_BID)).toBe(false);
    });

    it("Should not hold a purchase explained only by an attempt whose bid is unknown", () => {
        const rule = new WonByTheBot([BotAttempt.unknown()]);

        expect(rule.isSatisfiedBy(PERSON_WINNING_BID)).toBe(false);
    });

    it("Should hold a fixed-price item the bot withdrew", () => {
        const rule = new WonByTheBot([BotAttempt.withdrawal(FIXED_PRICE)]);

        expect(rule.isSatisfiedBy(FIXED_PRICE)).toBe(true);
    });
});
