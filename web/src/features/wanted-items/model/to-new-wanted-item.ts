import type { NewWantedItem } from "./new-wanted-item";
import { toMaxFor } from "./to-max-for";
import { toWearCriteria } from "./to-wear-criteria";
import type { WantedItemDraft } from "./wanted-item-draft";

export const toNewWantedItem = (name: string, draft: WantedItemDraft): NewWantedItem => ({
    name,
    maxFor: toMaxFor(draft),
    criteria: toWearCriteria(draft.wear),
    enabled: draft.enabled,
});
