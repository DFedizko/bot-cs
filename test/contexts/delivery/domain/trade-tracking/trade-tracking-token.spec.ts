import { inspect } from "node:util";
import { ValueObject } from "@/packages/building-blocks/value-object";
import { TradeTrackingToken } from "@/contexts/delivery/domain/trade-tracking/trade-tracking-token";
import { InvalidTradeTrackingTokenError } from "@/contexts/delivery/domain/trade-tracking/errors/invalid-trade-tracking-token.error";

const SECRET = "eyJ0eXAiOiJKV1QiLCJhbGciOiJFZERTQSJ9.secret.token";
const BLANK = "   ";

describe("TradeTrackingToken", () => {
    it("Should give the token only when asked for its value", () => {
        const token = new TradeTrackingToken(SECRET);

        expect(token.getValue()).toBe(SECRET);
    });

    it("Should be a value object", () => {
        const token = new TradeTrackingToken(SECRET);

        expect(token).toBeInstanceOf(ValueObject);
    });

    it("Should hide the token when turned into a string", () => {
        const token = new TradeTrackingToken(SECRET);

        expect(`${token}`).not.toContain(SECRET);
    });

    it("Should hide the token when serialized", () => {
        const token = new TradeTrackingToken(SECRET);

        expect(JSON.stringify({ token })).not.toContain(SECRET);
    });

    it("Should hide the token when inspected by a logger", () => {
        const token = new TradeTrackingToken(SECRET);

        expect(inspect(token)).not.toContain(SECRET);
    });

    it("Should hide the token when Bun prints it", () => {
        const token = new TradeTrackingToken(SECRET);

        expect(Bun.inspect(token)).not.toContain(SECRET);
    });

    it("Should refuse a blank token", () => {
        expect(() => new TradeTrackingToken(BLANK)).toThrow(InvalidTradeTrackingTokenError);
    });

    it("Should not show the refused value in its error", () => {
        expect(() => new TradeTrackingToken(BLANK)).toThrow("The Steam access token for trade tracking is empty");
    });
});
