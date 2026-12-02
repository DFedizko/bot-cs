import type { Wear } from "@/shared/model/wear/wear";
import type { AddedWantedItem } from "./added-wanted-item";
import { RETRYABLE_OUTCOME } from "./retryable-outcome";
import type { CatalogItem } from "./catalog-item";

export const toRetryWears = (added: ReadonlyArray<AddedWantedItem>, wears: ReadonlyArray<CatalogItem>): Array<Wear> => {
    const failed = added.filter(({ outcome }) => outcome === RETRYABLE_OUTCOME).map(({ name }) => name);
    return wears.filter(({ marketHashName }) => failed.includes(marketHashName)).flatMap(({ wear }) => wear ?? []);
};
