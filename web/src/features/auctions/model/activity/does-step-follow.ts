import { isEarlierStage } from "./is-earlier-stage";
import { STEPS_IN_ORDER } from "./skin-step";
import type { SkinStep, StepName } from "./skin-step";
import { stageOf } from "./stage-of";

const SALE_RETURNS: ReadonlyArray<StepName> = ["listed", "buyer_found", "sale_offer_cancelled"];

const orderOf = (step: StepName) => (STEPS_IN_ORDER[stageOf(step)] as ReadonlyArray<StepName>).indexOf(step);

export function doesStepFollow(next: SkinStep, current: SkinStep): boolean {
    if (stageOf(next.step) !== stageOf(current.step)) return isEarlierStage(current.step, next.step);
    if (stageOf(next.step) === "bidding") return next.at >= current.at;
    return orderOf(next.step) >= orderOf(current.step) || (SALE_RETURNS.includes(next.step) && next.at > current.at);
}
