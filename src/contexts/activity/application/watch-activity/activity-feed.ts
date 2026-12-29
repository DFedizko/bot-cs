import type { AccountActivityPrimitives } from "../account-activity/account-activity";
import type { LoggedEntry } from "./activity-entry";

export type ActivitySnapshot = {
    id: string;
    startedAt: number;
    activity: AccountActivityPrimitives;
    latest: readonly LoggedEntry[];
};

export interface ActivityFeed {
    presentOf(accountId: number): ActivitySnapshot;
    holds(id: string): boolean;
    follow(accountId: number, afterId: string): AsyncIterableIterator<LoggedEntry>;
}
