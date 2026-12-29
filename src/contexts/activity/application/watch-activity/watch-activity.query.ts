import { Query } from "@/packages/building-blocks/query";
import type { WatchActivityResponse } from "./watch-activity.response";

export type WatchActivityProps = { accountId: number; timeZone: string; lastId?: string };

export class WatchActivityQuery extends Query<WatchActivityResponse> {
    static override readonly QUERY_NAME = "watch_activity";
    readonly accountId: number;
    readonly timeZone: string;
    readonly lastId?: string;

    constructor({ accountId, timeZone, lastId }: WatchActivityProps) {
        super();
        this.accountId = accountId;
        this.timeZone = timeZone;
        this.lastId = lastId;
    }
}
