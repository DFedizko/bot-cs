import type { LoggedEntry } from "./activity-entry";
import type { PresentState } from "./present-state";

export type Outcome = "won" | "lost" | "left" | "sold";

export type ActivityState = Omit<PresentState, "now" | "entries"> & {
    lines: ReadonlyArray<LoggedEntry>;
    outcomes: Readonly<Record<string, Outcome>>;
};
