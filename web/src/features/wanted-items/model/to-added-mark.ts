import type { AddedMark } from "./added-mark";
import { describeMax } from "./describe-max";
import type { WantedItem } from "./wanted-item";

export const toAddedMark = ({ enabled, maxFor }: WantedItem): AddedMark => ({
    paused: !enabled,
    max: describeMax(maxFor),
});
