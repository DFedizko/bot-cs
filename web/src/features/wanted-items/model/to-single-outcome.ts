import type { AddOutcome } from "./add-outcome";
import type { AddedWantedItem } from "./added-wanted-item";

const ONE_ITEM = 1;

export const toSingleOutcome = (added: ReadonlyArray<AddedWantedItem>): AddOutcome | null =>
    added.length === ONE_ITEM ? (added[0]?.outcome ?? null) : null;
