import type { AddOutcome } from "./add-outcome";
import type { AddedWantedItem } from "./added-wanted-item";
import type { CatalogItem } from "./catalog-item";
import { toSingleOutcome } from "./to-single-outcome";

const SENTENCE_END = ".";
const SENTENCE_GAP = " ";
const LABEL_SEPARATOR = ", ";
const ADDED_OUTCOMES: ReadonlyArray<AddOutcome> = ["added", "not-paused"];
const FAILURE_REASONS: Readonly<Record<AddOutcome, string | null>> = {
    added: null,
    "not-paused": "added, but the bot couldn't pause it, so it is bidding now",
    "already-wanted": "already in your wanted list",
    failed: "the bot couldn't add it, try again in a moment",
};

const labelOf = (name: string, versions: ReadonlyArray<CatalogItem>) => {
    const version = versions.find(({ marketHashName }) => marketHashName === name);
    return [version?.phase, version?.wear].filter(Boolean).join(LABEL_SEPARATOR) || name;
};

const describeFailure = ({ name, outcome }: AddedWantedItem, versions: ReadonlyArray<CatalogItem>) => {
    const reason = FAILURE_REASONS[outcome];
    return reason ? [`${labelOf(name, versions)}: ${reason}${SENTENCE_END}`] : [];
};

export const describeAddFailures = (
    added: ReadonlyArray<AddedWantedItem>,
    versions: ReadonlyArray<CatalogItem>,
    pickedName: string,
): string | null => {
    const failures = added.flatMap((item) => describeFailure(item, versions));
    if (toSingleOutcome(added, pickedName) !== null || failures.length === 0) return null;
    const addedCount = added.filter(({ outcome }) => ADDED_OUTCOMES.includes(outcome)).length;
    return [`Added ${addedCount} of ${added.length}${SENTENCE_END}`, ...failures].join(SENTENCE_GAP);
};
