import { ValueObject } from "@/packages/building-blocks/value-object";
import { NegativeDurationError } from "./errors/negative-duration.error";

export class CycleTime extends ValueObject<number> {
    static readonly DAY_MS = 86_400_000;

    static between(boughtAt: number, creditedAt: number): CycleTime {
        const milliseconds = creditedAt - boughtAt;
        if (milliseconds < 0) throw new NegativeDurationError(milliseconds);
        return new CycleTime(milliseconds);
    }

    toMilliseconds(): number {
        return this.value;
    }

    toDays(): number {
        return this.value / CycleTime.DAY_MS;
    }
}
