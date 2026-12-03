import type { AddedWantedItem } from "./added-wanted-item";
import { RETRYABLE_OUTCOME } from "./retryable-outcome";

export const toSettledNames = (added: ReadonlyArray<AddedWantedItem>): Array<string> =>
    added.filter(({ outcome }) => outcome !== RETRYABLE_OUTCOME).map(({ name }) => name);
