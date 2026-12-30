import type { Outcome } from "./activity-state";
import type { PresentState } from "./present-state";
import type { StepName } from "./skin-step";

const OUTCOME_OF_RESULT: Partial<Record<StepName, Outcome>> = {
    lost: "lost",
    left: "left",
    received: "won",
    credited: "sold",
};

type Present = Pick<PresentState, "skins" | "finished">;

export function recallOutcomes({ skins, finished }: Present): Readonly<Record<string, Outcome>> {
    const bought = skins.filter(({ stage }) => stage === "receiving").map(({ itemId }) => [itemId, "won"] as const);
    const ended = finished.flatMap(({ itemId, result }) => {
        const outcome = OUTCOME_OF_RESULT[result];
        return outcome ? [[itemId, outcome] as const] : [];
    });
    return Object.fromEntries([...ended, ...bought]);
}
