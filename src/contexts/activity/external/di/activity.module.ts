import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { TradeStepsReader } from "@/contexts/trade-records";
import { TRADE_STEPS_READER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Clock } from "@/packages/application/clock";
import { UUID } from "@/packages/domain-primitives/uuid";
import { CLOCK, QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { ActivityFeed } from "../../application/watch-activity/activity-feed";
import { WatchActivityQueryHandler } from "../../application/watch-activity/watch-activity.query-handler";
import { TradeHistoryTradeRecordsAdapter } from "../../infrastructure/gateways/trade-history.trade-records-adapter";
import { AccountActivitiesInMemory } from "../../infrastructure/log/account-activities.in-memory";
import { ActivityLogInMemory } from "../../infrastructure/log/activity-log.in-memory";
import { bindActivityCommands } from "./activity-commands.bindings";
import { bindActivityListeners } from "./activity-listeners.bindings";
import {
    ACCOUNT_ACTIVITIES,
    ACTIVITY_FEED,
    ACTIVITY_LOG,
    TRADE_HISTORY,
    WATCH_ACTIVITY_HANDLER,
} from "./activity.identifiers";

export class ActivityModule extends ContainerModule {
    constructor() {
        super((options) => ActivityModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        ActivityModule.bindMemory(options);
        ActivityModule.bindReading(options);
        bindActivityCommands(options);
        bindActivityListeners(options);
    }

    private static bindMemory({ bind }: ContainerModuleLoadOptions): void {
        bind(ACCOUNT_ACTIVITIES)
            .toResolvedValue(() => new AccountActivitiesInMemory())
            .inSingletonScope();
        bind(ACTIVITY_LOG)
            .toResolvedValue(
                (clock: Clock, activities: AccountActivitiesInMemory) =>
                    new ActivityLogInMemory(clock, UUID.create().getValue(), activities),
                [CLOCK, ACCOUNT_ACTIVITIES],
            )
            .inSingletonScope();
        bind(ACTIVITY_FEED).toService(ACTIVITY_LOG);
    }

    private static bindReading({ bind }: ContainerModuleLoadOptions): void {
        bind(TRADE_HISTORY)
            .toResolvedValue(
                (steps: TradeStepsReader) => new TradeHistoryTradeRecordsAdapter(steps),
                [TRADE_STEPS_READER],
            )
            .inSingletonScope();
        bind(WATCH_ACTIVITY_HANDLER)
            .toResolvedValue(
                (feed: ActivityFeed, clock: Clock) => new WatchActivityQueryHandler(feed, clock),
                [ACTIVITY_FEED, CLOCK],
            )
            .inSingletonScope();
        bind(QUERY_HANDLER).toService(WATCH_ACTIVITY_HANDLER);
    }
}
