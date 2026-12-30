import { doesStepFollow } from "./does-step-follow";
import type { SkinInProgress } from "./skin-in-progress";
import type { SkinStep } from "./skin-step";
import { stageOf } from "./stage-of";

export function moveSkin(skin: SkinInProgress, next: SkinStep, itemName: string | null): SkinInProgress {
    const known = {
        ...skin,
        itemName: skin.itemName ?? itemName,
        firstSeenAt: Math.min(skin.firstSeenAt, next.at),
    };
    if (!doesStepFollow(next, { step: skin.step, at: skin.stepAt })) return known;
    return { ...known, stage: stageOf(next.step), step: next.step, stepAt: next.at };
}
