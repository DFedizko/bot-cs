import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { TradeStepsReader } from "@/contexts/trade-records";
import { TRADE_STEPS_READER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import { UUID } from "@/packages/domain-primitives/uuid";
import { CLOCK, LOGGER, QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { ActivityLog } from "../../application/activity-log";
import type { TradeHistory } from "../../application/watch-activity/trade-history";
import { WatchActivityQueryHandler } from "../../application/watch-activity/watch-activity.query-handler";
import { TradeHistoryTradeRecordsAdapter } from "../../infrastructure/gateways/trade-history.trade-records-adapter";
import { ActivityLogInMemory } from "../../infrastructure/log/activity-log.in-memory";
import { bindActivityListeners } from "./activity-listeners.bindings";
import { ACTIVITY_LOG, TRADE_HISTORY, WATCH_ACTIVITY_HANDLER } from "./activity.identifiers";

export class ActivityModule extends ContainerModule {
    constructor() {
        super((options) => ActivityModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        ActivityModule.bindReading(options);
        bindActivityListeners(options);
    }

    private static bindReading({ bind }: ContainerModuleLoadOptions): void {
        bind(ACTIVITY_LOG)
            .toResolvedValue((clock: Clock) => new ActivityLogInMemory(clock, UUID.create().getValue()), [CLOCK])
            .inSingletonScope();
        bind(TRADE_HISTORY)
            .toResolvedValue(
                (steps: TradeStepsReader) => new TradeHistoryTradeRecordsAdapter(steps),
                [TRADE_STEPS_READER],
            )
            .inSingletonScope();
        bind(WATCH_ACTIVITY_HANDLER)
            .toResolvedValue(
                (log: ActivityLog, history: TradeHistory, clock: Clock, logger: Logger) =>
                    new WatchActivityQueryHandler(log, history, clock, logger),
                [ACTIVITY_LOG, TRADE_HISTORY, CLOCK, LOGGER],
            )
            .inSingletonScope();
        bind(QUERY_HANDLER).toService(WATCH_ACTIVITY_HANDLER);
    }
}
