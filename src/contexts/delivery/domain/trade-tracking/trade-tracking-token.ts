import { InvalidTradeTrackingTokenError } from "./errors/invalid-trade-tracking-token.error";

const REDACTED = "[redacted trade tracking token]";
const INSPECT = Symbol.for("nodejs.util.inspect.custom");

export class TradeTrackingToken {
    readonly #value: string;

    constructor(value: string) {
        if (!value.trim()) throw new InvalidTradeTrackingTokenError();
        this.#value = value;
    }

    reveal(): string {
        return this.#value;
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
