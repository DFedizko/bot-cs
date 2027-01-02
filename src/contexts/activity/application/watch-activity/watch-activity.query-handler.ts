import type { Clock } from "@/packages/application/clock";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { ActivityFeed } from "./activity-feed";
import type { DetailsCompleter } from "./details-completer";
import { PresentStateMapper } from "./present-state.mapper";
import { ShownEntries } from "./shown-entries";
import { WatchActivityQuery } from "./watch-activity.query";
import type { WatchActivityResponse } from "./watch-activity.response";

export class WatchActivityQueryHandler implements QueryHandler<WatchActivityQuery, WatchActivityResponse> {
    constructor(
        private readonly feed: ActivityFeed,
        private readonly clock: Clock,
        private readonly details: DetailsCompleter,
    ) {}

    subscribedTo(): string {
        return WatchActivityQuery.QUERY_NAME;
    }

    async handle({ accountId, timeZone, lastId }: WatchActivityQuery): Promise<WatchActivityResponse> {
        if (lastId !== undefined && this.feed.holds(lastId))
            return { present: null, live: this.follow(accountId, lastId) };
        await this.details.awaitCatalog();
        const snapshot = this.feed.presentOf(accountId);
        const complete = await this.details.completeSnapshot(snapshot);
        const state = PresentStateMapper.toPresentState(complete, this.clock.now(), timeZone);
        return { present: { id: snapshot.id, state }, live: this.follow(accountId, snapshot.id) };
    }

    private follow(accountId: number, afterId: string): ShownEntries {
        return new ShownEntries(this.feed.follow(accountId, afterId), this.details);
    }
}
