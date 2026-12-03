import type { AddOutcome } from "./add-outcome";
import type { AddedWantedItem } from "./added-wanted-item";

const ONE_ITEM = 1;

export const toSingleOutcome = (added: ReadonlyArray<AddedWantedItem>, pickedName: string): AddOutcome | null => {
    if (added.length !== ONE_ITEM) return null;
    const outcome = added.find(({ name }) => name === pickedName)?.outcome;
    return outcome ?? null;
};
