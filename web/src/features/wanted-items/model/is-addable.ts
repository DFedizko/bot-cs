import type { AddedWantedItem } from "./added-wanted-item";
import { RETRYABLE_OUTCOME } from "./retryable-outcome";

const isSettled = (name: string, added: ReadonlyArray<AddedWantedItem>) =>
    added.some((item) => item.name === name && item.outcome !== RETRYABLE_OUTCOME);

export const isAddable = (names: ReadonlyArray<string>, added: ReadonlyArray<AddedWantedItem>) =>
    names.some((name) => !isSettled(name, added));
