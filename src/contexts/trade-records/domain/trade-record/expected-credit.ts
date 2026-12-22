import { ValueObject } from "@/packages/building-blocks/value-object";

export type SaleTimes = { soldAt: number; reversalWindowEndsAt: number | null };

export class ExpectedCredit extends ValueObject<number> {
    private static readonly HOUR_MS = 3_600_000;
    private static readonly MARGIN_HOURS = 6;
    private static readonly LONGEST_WINDOW_DAYS = 8;
    private static readonly HOURS_PER_DAY = 24;
    static readonly MARGIN_MS = ExpectedCredit.MARGIN_HOURS * ExpectedCredit.HOUR_MS;
    static readonly LONGEST_WINDOW_MS =
        ExpectedCredit.LONGEST_WINDOW_DAYS * ExpectedCredit.HOURS_PER_DAY * ExpectedCredit.HOUR_MS;

    static of({ soldAt, reversalWindowEndsAt }: SaleTimes): ExpectedCredit {
        return new ExpectedCredit(reversalWindowEndsAt ?? soldAt + ExpectedCredit.LONGEST_WINDOW_MS);
    }

    isLateAt(now: number): boolean {
        return this.lateByAt(now) >= ExpectedCredit.MARGIN_MS;
    }

    lateByAt(now: number): number {
        return now - this.value;
    }
}
