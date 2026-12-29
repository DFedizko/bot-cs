import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { ActivityLog } from "../activity-log";
import { ACTIVITY_LOG_EVENTS } from "../activity.log-events";
import { ActivityMessages } from "./activity-messages";
import { presentState } from "./present-state";
import type { TradeHistory } from "./trade-history";
import { WatchActivityQuery } from "./watch-activity.query";
import type { WatchActivityResponse } from "./watch-activity.response";

export class WatchActivityQueryHandler implements QueryHandler<WatchActivityQuery, WatchActivityResponse> {
    constructor(
        private readonly log: ActivityLog,
        private readonly history: TradeHistory,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return WatchActivityQuery.QUERY_NAME;
    }

    async handle({ accountId, timeZone, lastId }: WatchActivityQuery): Promise<WatchActivityResponse> {
        if (lastId !== undefined && this.log.holds(lastId))
            return { messages: new ActivityMessages(this.log.follow(accountId, lastId)) };
        await this.recallTrades(accountId);
        const snapshot = this.log.snapshotOf(accountId);
        const { id } = snapshot;
        const data = presentState(snapshot, this.clock.now(), timeZone);
        return { messages: new ActivityMessages(this.log.follow(accountId, id), { id, name: "state", data }) };
    }

    private async recallTrades(accountId: number): Promise<void> {
        try {
            this.log.recall(await this.history.listLatest(accountId));
        } catch (error: unknown) {
            this.logger.warn(ACTIVITY_LOG_EVENTS.HISTORY_UNAVAILABLE, { accountId }, error);
        }
    }
}
