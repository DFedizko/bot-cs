import { ValueObject } from "@/packages/building-blocks/value-object";

export type KnownSaleTimes = { soldAt: number | null; reversalWindowEndsAt: number | null };

export class EarliestCredit extends ValueObject<number> {
    private static readonly HOUR_MS = 3_600_000;
    private static readonly HOURS_PER_DAY = 24;
    private static readonly SHORTEST_WINDOW_DAYS = 7;
    private static readonly SHORTEST_WINDOW_MS =
        EarliestCredit.SHORTEST_WINDOW_DAYS * EarliestCredit.HOURS_PER_DAY * EarliestCredit.HOUR_MS;
    private static readonly PAID_EARLY_MS = EarliestCredit.HOUR_MS;
    private static readonly UNKNOWN = Number.POSITIVE_INFINITY;

    static of({ soldAt, reversalWindowEndsAt }: KnownSaleTimes): EarliestCredit {
        const shortestEnd = soldAt === null ? EarliestCredit.UNKNOWN : soldAt + EarliestCredit.SHORTEST_WINDOW_MS;
        return new EarliestCredit((reversalWindowEndsAt ?? shortestEnd) - EarliestCredit.PAID_EARLY_MS);
    }

    allows(moment: number): boolean {
        return moment >= this.value;
    }
}
