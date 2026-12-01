import { isWear } from "@/shared/model/wear/is-wear";
import type { Wear } from "@/shared/model/wear/wear";
import type { Criterion } from "./criterion";
import { WEAR_CRITERION } from "./wear-criterion";

export const findWear = (criteria: ReadonlyArray<Criterion>): Wear | null => {
    const wear = criteria.find(({ type }) => type === WEAR_CRITERION)?.value ?? null;
    return isWear(wear) ? wear : null;
};
