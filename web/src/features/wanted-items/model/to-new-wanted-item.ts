import type { NewWantedItem } from "./new-wanted-item";
import { toMaxFor } from "./to-max-for";
import type { WantedItemDraft } from "./wanted-item-draft";

export const toNewWantedItem = (name: string, draft: WantedItemDraft): NewWantedItem => ({
    name,
    maxFor: toMaxFor(draft),
    enabled: draft.enabled,
});
