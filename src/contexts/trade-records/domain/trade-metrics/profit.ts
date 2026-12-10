import { ValueObject } from "@/packages/building-blocks/value-object";
import { Money } from "@/packages/domain-primitives/money";
import { COIN } from "@/contexts/shared-kernel/domain/currencies";

type ProfitProps = { costCents: number; revenueCents: number; final: boolean };

export class Profit extends ValueObject<{ amount: Money; final: boolean }> {
    static of({ costCents, revenueCents, final }: ProfitProps): Profit {
        const revenue = Money.fromCents({ amount: revenueCents, currency: COIN });
        const cost = Money.fromCents({ amount: costCents, currency: COIN });
        return new Profit({ amount: revenue.substract(cost), final });
    }

    getCents(): number {
        return this.value.amount.toCents();
    }

    isFinal(): boolean {
        return this.value.final;
    }
}
