import { Shape } from "@/shared/lib/shape/shape";
import type { LoggedEntry } from "../../model/activity/activity-entry";
import type { ActivityMessage } from "../../model/activity/activity-message";
import type { PresentState } from "../../model/activity/present-state";
import { ENTRY_SHAPES, FINISHED_SHAPE, SKIN_SHAPE, STATE_SHAPE } from "./activity-shapes";

type StreamedMessage = { id: string; name: string; data: string };

const HEARTBEAT = "heartbeat";
const STATE = "state";
const HEARTBEAT_SHAPE = Shape.object({ now: Shape.number });

const parseJson = (data: string): unknown => {
    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
};

const isEntry = (value: unknown): value is LoggedEntry =>
    Shape.isObject(value) &&
    typeof value.kind === "string" &&
    Object.hasOwn(ENTRY_SHAPES, value.kind) &&
    ENTRY_SHAPES[value.kind](value);

const isLoggedEntry = (value: unknown) => isEntry(value) && Shape.text(value.id);

const readState = (value: unknown): ActivityMessage | null => {
    if (!STATE_SHAPE(value)) return null;
    const state = value as PresentState;
    return {
        name: STATE,
        state: {
            ...state,
            skins: state.skins.filter(SKIN_SHAPE),
            finished: state.finished.filter(FINISHED_SHAPE),
            entries: state.entries.filter(isLoggedEntry),
        },
    };
};

const readHeartbeat = (value: unknown): ActivityMessage | null =>
    HEARTBEAT_SHAPE(value) ? { name: HEARTBEAT, now: (value as { now: number }).now } : null;

export function readActivityMessage({ id, name, data }: StreamedMessage): ActivityMessage | null {
    const value = parseJson(data);
    if (name === STATE) return readState(value);
    if (name === HEARTBEAT) return readHeartbeat(value);
    return isEntry(value) && value.kind === name ? { name: "entry", entry: { ...value, id } } : null;
}
