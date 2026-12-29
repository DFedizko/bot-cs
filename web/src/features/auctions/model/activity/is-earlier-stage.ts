import type { StepName } from "./skin-step";
import { stageOf } from "./stage-of";
import { STAGES } from "./stages";

export const isEarlierStage = (step: StepName, than: StepName): boolean =>
    STAGES.indexOf(stageOf(step)) < STAGES.indexOf(stageOf(than));
