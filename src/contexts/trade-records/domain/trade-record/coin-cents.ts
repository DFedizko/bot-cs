import { NegativeCentsError } from "./errors/negative-cents.error";

export class CoinCents {
    static readonly NONE = 0;

    static require(field: string, cents: number): void {
        if (!CoinCents.isAmount(cents)) throw new NegativeCentsError(field, cents);
    }

    private static isAmount(cents: number): boolean {
        return Number.isInteger(cents) && cents >= CoinCents.NONE;
    }

    static knownOrNull(cents: number | null): number | null {
        return cents !== null && CoinCents.isAmount(cents) ? cents : null;
    }
}
