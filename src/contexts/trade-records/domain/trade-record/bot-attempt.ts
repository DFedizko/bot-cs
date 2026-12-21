import { ValueObject } from "@/packages/building-blocks/value-object";

type BidCents = number | null;

export class BotAttempt extends ValueObject<BidCents> {
    private static readonly NO_BID = null;

    private constructor(bidCents: BidCents) {
        super(bidCents);
    }

    static bid(cents: number): BotAttempt {
        return new BotAttempt(cents);
    }

    static withdrawal(): BotAttempt {
        return new BotAttempt(BotAttempt.NO_BID);
    }

    static of(bidCents: BidCents): BotAttempt {
        return new BotAttempt(bidCents);
    }

    wins(purchaseCents: number): boolean {
        return this.value === BotAttempt.NO_BID || this.value === purchaseCents;
    }
}
