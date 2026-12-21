import { ValueObject } from "@/packages/building-blocks/value-object";

export enum BotAttemptKind {
    BID = "bid",
    WITHDRAWAL = "withdrawal",
    UNKNOWN = "unknown",
}

type Attempt = { kind: BotAttemptKind; cents: number | null };

export class BotAttempt extends ValueObject<Attempt> {
    private static readonly NO_CENTS = null;

    private constructor(attempt: Attempt) {
        super(attempt);
    }

    static bid(cents: number): BotAttempt {
        return new BotAttempt({ kind: BotAttemptKind.BID, cents });
    }

    static withdrawal(cents: number): BotAttempt {
        return new BotAttempt({ kind: BotAttemptKind.WITHDRAWAL, cents });
    }

    static unknown(): BotAttempt {
        return new BotAttempt({ kind: BotAttemptKind.UNKNOWN, cents: BotAttempt.NO_CENTS });
    }

    static of(kind: BotAttemptKind, cents: number | null): BotAttempt {
        if (cents === null) return BotAttempt.unknown();
        if (kind === BotAttemptKind.WITHDRAWAL) return BotAttempt.withdrawal(cents);
        if (kind === BotAttemptKind.BID) return BotAttempt.bid(cents);
        return BotAttempt.unknown();
    }

    wins(purchaseCents: number): boolean {
        if (this.value.kind === BotAttemptKind.WITHDRAWAL) return true;
        return this.value.kind === BotAttemptKind.BID && this.value.cents === purchaseCents;
    }
}
