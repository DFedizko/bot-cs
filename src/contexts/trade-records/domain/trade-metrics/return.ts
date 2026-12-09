import { ValueObject } from "@/packages/building-blocks/value-object";
import type { Profit } from "./profit";
import { FreeItemError } from "./errors/free-item.error";

export class Return extends ValueObject<number> {
    private static readonly BASIS_POINTS = 10_000;

    static of(profit: Profit, costCents: number): Return {
        if (costCents <= 0) throw new FreeItemError(costCents);
        return new Return(profit.getCents() / costCents);
    }

    getRatio(): number {
        return this.value;
    }

    toBasisPoints(): number {
        return Math.round(this.value * Return.BASIS_POINTS);
    }
}
