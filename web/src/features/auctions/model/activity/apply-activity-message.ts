import type { LoggedEntry } from "./activity-entry";
import type { ActivityMessage } from "./activity-message";
import type { ActivityState } from "./activity-state";
import { applyEntry } from "./apply-entry";
import { dropAbandonedSkins } from "./drop-abandoned-skins";
import { LINES_LIMIT } from "./lines-limit";
import type { PresentState } from "./present-state";
import { recallOutcomes } from "./recall-outcomes";

const startFrom = ({ now: _now, entries, ...present }: PresentState): ActivityState => ({
    ...present,
    lines: entries.slice(-LINES_LIMIT),
    outcomes: recallOutcomes(present),
});

const hearHeartbeat = (state: ActivityState, now: number): ActivityState => {
    const skins = dropAbandonedSkins(state.skins, now);
    return skins === state.skins ? state : { ...state, skins };
};

const addLine = (lines: ReadonlyArray<LoggedEntry>, line: LoggedEntry) => [...lines, line].slice(-LINES_LIMIT);

export function applyActivityMessage(state: ActivityState | null, message: ActivityMessage): ActivityState | null {
    if (message.name === "state") return startFrom(message.state);
    if (!state) return state;
    if (message.name === "heartbeat") return hearHeartbeat(state, message.now);
    const { entry } = message;
    if (state.lines.some(({ id }) => id === entry.id)) return state;
    return { ...applyEntry(state, entry), lines: addLine(state.lines, entry) };
}
