import { ValueObject } from "@/packages/building-blocks/value-object";
import { InvalidTradeTrackingTokenError } from "./errors/invalid-trade-tracking-token.error";

const REDACTED = "[redacted trade tracking token]";
const INSPECT = Symbol.for("nodejs.util.inspect.custom");

export class TradeTrackingToken extends ValueObject<string> {
    constructor(value: string) {
        if (!value.trim()) throw new InvalidTradeTrackingTokenError();
        super(value);
    }

    toString(): string {
        return REDACTED;
    }

    toJSON(): string {
        return REDACTED;
    }

    [INSPECT](): string {
        return REDACTED;
    }
}
