import type { LoggedEntry } from "./activity-entry";
import type { PresentState } from "./present-state";

export type ActivityMessage =
    { name: "state"; state: PresentState } | { name: "heartbeat"; now: number } | { name: "entry"; entry: LoggedEntry };
