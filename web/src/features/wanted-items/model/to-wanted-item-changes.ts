import { createEditDraft } from "./create-edit-draft";
import type { MaxFor } from "./max-for";
import { toMaxFor } from "./to-max-for";
import { toWearCriteria } from "./to-wear-criteria";
import type { WantedItem } from "./wanted-item";
import type { WantedItemChanges } from "./wanted-item-changes";
import type { WantedItemDraft } from "./wanted-item-draft";
import { WEAR_CRITERION } from "./wear-criterion";

const isSameMax = (left: MaxFor, right: MaxFor) => left.type === right.type && left.value === right.value;

const changeMax = (original: WantedItemDraft, draft: WantedItemDraft): WantedItemChanges => {
    const maxFor = toMaxFor(draft);
    return isSameMax(toMaxFor(original), maxFor) ? {} : { maxFor };
};

const changeCriteria = (item: WantedItem, original: WantedItemDraft, draft: WantedItemDraft): WantedItemChanges => {
    if (original.wear === draft.wear) return {};
    const others = item.criteria.filter(({ type }) => type !== WEAR_CRITERION);
    return { criteria: [...others, ...toWearCriteria(draft.wear)] };
};

export const toWantedItemChanges = (item: WantedItem, draft: WantedItemDraft): WantedItemChanges | null => {
    const original = createEditDraft(item, draft.currency);
    const changes = { ...changeMax(original, draft), ...changeCriteria(item, original, draft) };
    return Object.keys(changes).length > 0 ? changes : null;
};
