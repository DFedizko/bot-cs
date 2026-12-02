import { createEditDraft } from "./create-edit-draft";
import type { MaxFor } from "./max-for";
import { toMaxFor } from "./to-max-for";
import type { WantedItem } from "./wanted-item";
import type { WantedItemChanges } from "./wanted-item-changes";
import type { WantedItemDraft } from "./wanted-item-draft";

const isSameMax = (left: MaxFor, right: MaxFor) => left.type === right.type && left.value === right.value;

export const toWantedItemChanges = (item: WantedItem, draft: WantedItemDraft): WantedItemChanges | null => {
    const original = createEditDraft(item, draft.currency);
    const maxFor = toMaxFor(draft);
    return isSameMax(toMaxFor(original), maxFor) ? null : { maxFor };
};
