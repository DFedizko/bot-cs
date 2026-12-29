import type { ActivityState, Outcome } from "./activity-state";

export function countOutcome(state: ActivityState, itemId: string, outcome: Outcome): ActivityState {
    const { today, outcomes } = state;
    const known = outcomes[itemId] as Outcome | undefined;
    if (known === outcome || known === "won") return state;
    const corrected = known ? { ...today, [known]: Math.max(0, today[known] - 1) } : today;
    return {
        ...state,
        today: { ...corrected, [outcome]: corrected[outcome] + 1 },
        outcomes: { ...outcomes, [itemId]: outcome },
    };
}
