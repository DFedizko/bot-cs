import { STEPS_IN_ORDER } from "./skin-step";
import type { SkinStage, StepName } from "./skin-step";
import { STAGES } from "./stages";

const isStepOf = (stage: SkinStage, step: StepName) =>
    (STEPS_IN_ORDER[stage] as ReadonlyArray<StepName>).includes(step);

export const stageOf = (step: StepName): SkinStage => STAGES.find((stage) => isStepOf(stage, step)) ?? "bidding";
