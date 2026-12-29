import type { ActivityEntry, ActivityFact } from "./activity-entry";
import type { ActivityState } from "./projection/activity-state";

export type LoggedEntry = { id: string; entry: ActivityEntry };

export type ActivitySnapshot = {
    id: string;
    startedAt: number;
    state: ActivityState;
    latest: readonly LoggedEntry[];
};

export interface ActivityLog {
    append(fact: ActivityFact): void;
    recall(history: readonly ActivityFact[]): void;
    snapshotOf(accountId: number): ActivitySnapshot;
    holds(id: string): boolean;
    follow(accountId: number, afterId: string): AsyncIterableIterator<LoggedEntry>;
}
