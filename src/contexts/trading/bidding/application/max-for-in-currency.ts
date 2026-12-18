import type { MaxForPrimitives, MaxForType } from "../domain/wanted-item/max-for/max-for";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";

export type MaxValueInCurrency = MaxForPrimitives<MaxForType.VALUE> & {
    currency?: UserCurrency;
};

export type MaxForInCurrency = MaxForPrimitives<MaxForType.PERCENTAGE> | MaxValueInCurrency;
