import type { Wear } from "@/shared/model/wear/wear";
import type { Criterion } from "./criterion";
import { WEAR_CRITERION } from "./wear-criterion";

export const toWearCriteria = (wear: Wear | null): Array<Criterion> =>
    wear ? [{ type: WEAR_CRITERION, value: wear }] : [];
