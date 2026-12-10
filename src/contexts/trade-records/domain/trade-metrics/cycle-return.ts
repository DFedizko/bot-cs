import { ValueObject } from "@/packages/building-blocks/value-object";
import type { CycleTime } from "./cycle-time";
import type { Return } from "./return";
import { InstantCycleError } from "./errors/instant-cycle.error";

export class CycleReturn extends ValueObject<{ ratio: number; days: number }> {
    private static readonly PARTS_PER_MILLION = 1_000_000;
    private static readonly YEAR_DAYS = 365;
    private static readonly WHOLE = 1;

    static of(tradeReturn: Return, cycleTime: CycleTime): CycleReturn {
        if (cycleTime.toMilliseconds() === 0) throw new InstantCycleError();
        return new CycleReturn({ ratio: tradeReturn.getRatio(), days: cycleTime.toDays() });
    }

    static ofDaily(dailyPartsPerMillion: number): CycleReturn {
        return new CycleReturn({
            ratio: dailyPartsPerMillion / CycleReturn.PARTS_PER_MILLION,
            days: CycleReturn.WHOLE,
        });
    }

    toDailyPartsPerMillion(): number {
        return this.toPartsPerMillion(this.compoundOver(CycleReturn.WHOLE));
    }

    toAnnualizedPartsPerMillion(): number {
        return this.toPartsPerMillion(this.compoundOver(CycleReturn.YEAR_DAYS));
    }

    private toPartsPerMillion(ratio: number): number {
        return Math.round(ratio * CycleReturn.PARTS_PER_MILLION);
    }

    private compoundOver(days: number): number {
        const growth = CycleReturn.WHOLE + this.value.ratio;
        return growth ** (days / this.value.days) - CycleReturn.WHOLE;
    }
}
