import type { ConnectionEntry, SeenEntry } from "../activity-entry";
import type { ActivityState, SkinInProgress } from "./activity-state";

const MINUTE_MS = 60_000;
const MINUTES_KEPT = 60;
const UNTOLD_END_MS = 10 * MINUTE_MS;

export const countChecked = (state: ActivityState, at: number, count: number): ActivityState => {
    const minute = Math.floor(at / MINUTE_MS);
    const known = state.checked.find((checked) => checked.minute === minute)?.count ?? 0;
    const others = state.checked.filter((checked) => checked.minute !== minute);
    const checked = [...others, { minute, count: known + count }].filter(
        (counted) => counted.minute > minute - MINUTES_KEPT,
    );
    return { ...state, checked };
};

const isForgotten = ({ stage, step, endsAt, firstSeenAt }: SkinInProgress, now: number): boolean => {
    if (stage !== "bidding") return false;
    if (endsAt !== null) return now - endsAt > UNTOLD_END_MS;
    return step === "approved" && now - firstSeenAt > MINUTE_MS;
};

export const applySeen = (state: ActivityState, { at, count }: SeenEntry): ActivityState => ({
    ...countChecked(state, at, count),
    skins: state.skins.filter((skin) => !isForgotten(skin, at)),
});

export const applyConnection = (state: ActivityState, { kind, at, attempt }: ConnectionEntry): ActivityState => {
    const isConnected = kind === "online";
    const isSame = state.connection?.isConnected === isConnected;
    return { ...state, connection: { isConnected, attempt, since: isSame ? (state.connection?.since ?? at) : at } };
};
