import type { LoggedEntry } from "./activity-entry";
import type { ActivityMessage } from "./activity-message";
import type { ActivityState } from "./activity-state";
import { applyEntry } from "./apply-entry";
import { LINES_LIMIT } from "./lines-limit";
import type { PresentState } from "./present-state";
import { recallOutcomes } from "./recall-outcomes";

const startFrom = ({ now: _now, entries, ...present }: PresentState): ActivityState => ({
    ...present,
    lines: entries.slice(-LINES_LIMIT),
    outcomes: recallOutcomes(present),
});

const addLine = (lines: ReadonlyArray<LoggedEntry>, line: LoggedEntry) => [...lines, line].slice(-LINES_LIMIT);

export function applyActivityMessage(state: ActivityState | null, message: ActivityMessage): ActivityState | null {
    if (message.name === "state") return startFrom(message.state);
    if (!state || message.name === "heartbeat") return state;
    const { entry } = message;
    if (state.lines.some(({ id }) => id === entry.id)) return state;
    return { ...applyEntry(state, entry), lines: addLine(state.lines, entry) };
}
