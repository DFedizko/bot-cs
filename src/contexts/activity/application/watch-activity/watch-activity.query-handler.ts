import type { Clock } from "@/packages/application/clock";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { ActivityFeed } from "./activity-feed";
import { PresentStateMapper } from "./present-state.mapper";
import { WatchActivityQuery } from "./watch-activity.query";
import type { WatchActivityResponse } from "./watch-activity.response";

export class WatchActivityQueryHandler implements QueryHandler<WatchActivityQuery, WatchActivityResponse> {
    constructor(
        private readonly feed: ActivityFeed,
        private readonly clock: Clock,
    ) {}

    subscribedTo(): string {
        return WatchActivityQuery.QUERY_NAME;
    }

    async handle({ accountId, timeZone, lastId }: WatchActivityQuery): Promise<WatchActivityResponse> {
        if (lastId !== undefined && this.feed.holds(lastId))
            return { present: null, live: this.feed.follow(accountId, lastId) };
        const snapshot = this.feed.presentOf(accountId);
        const state = PresentStateMapper.toPresentState(snapshot, this.clock.now(), timeZone);
        return { present: { id: snapshot.id, state }, live: this.feed.follow(accountId, snapshot.id) };
    }
}
