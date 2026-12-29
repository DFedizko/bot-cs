import type { FinishedSkin } from "./finished-skin";
import { isEarlierStage } from "./is-earlier-stage";
import { isEnding } from "./is-ending";
import type { SkinStep, StepName } from "./skin-step";
import { stageOf } from "./stage-of";

const SALE_STARTS: ReadonlyArray<StepName> = ["listed", "buyer_found"];

export function hasEndedBefore({ step, at }: SkinStep, finished: FinishedSkin | undefined): boolean {
    if (!finished) return false;
    if (stageOf(step) !== stageOf(finished.result)) return isEarlierStage(step, finished.result);
    const isSoldAgain = SALE_STARTS.includes(step) && at > finished.endedAt;
    return !isEnding(step) && !isSoldAgain;
}
