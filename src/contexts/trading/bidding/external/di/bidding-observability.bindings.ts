import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { Logger } from "@/packages/application/logger";
import type { Clock } from "@/packages/application/clock";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { TimerTimeoutAdapter } from "@/packages/external/scheduling/timer.timeout-adapter";
import { ClockSystemAdapter } from "@/packages/external/clock/clock.system-adapter";
import type { EventBus } from "@/packages/application/event-bus";
import type { Announcer } from "../../application/announcer";
import { EvaluationNewsAnnouncingAdapter } from "../../infrastructure/announcements/evaluation-news.announcing-adapter";
import { AnnouncerDeferredAdapter } from "../../infrastructure/announcements/announcer.deferred-adapter";
import { EvaluationTallyLoggingAdapter } from "../../infrastructure/observability/evaluation-tally.logging-adapter";
import { AuctionJournalLoggingAdapter } from "../../infrastructure/observability/auction-journal.logging-adapter";
import {
    ANNOUNCEMENT_TIMER,
    ANNOUNCER,
    AUCTION_JOURNAL,
    BIDDING_CLOCK,
    BIDDING_TIMER,
    EVALUATION_NEWS,
    EVALUATION_TALLY,
} from "./bidding.identifiers";

export const bindBiddingObservability = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(BIDDING_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(BIDDING_CLOCK)
        .toResolvedValue(() => new ClockSystemAdapter())
        .inSingletonScope();
    bind(ANNOUNCEMENT_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(ANNOUNCER)
        .toResolvedValue(
            (bus: EventBus, timer: Timer, logger: Logger) => new AnnouncerDeferredAdapter(bus, timer, logger),
            [ASYNC_EVENT_BUS, ANNOUNCEMENT_TIMER, LOGGER],
        )
        .inSingletonScope();
    bind(EVALUATION_NEWS)
        .toResolvedValue(
            (announcer: Announcer, timer: Timer, clock: Clock) =>
                new EvaluationNewsAnnouncingAdapter(announcer, timer, clock),
            [ANNOUNCER, ANNOUNCEMENT_TIMER, BIDDING_CLOCK],
        )
        .inSingletonScope();
    bind(EVALUATION_TALLY)
        .toResolvedValue(
            (logger: Logger, timer: Timer) => new EvaluationTallyLoggingAdapter(logger, timer),
            [LOGGER, BIDDING_TIMER],
        )
        .inSingletonScope();
    bind(AUCTION_JOURNAL)
        .toResolvedValue(
            (logger: Logger, timer: Timer, clock: Clock, announcer: Announcer) =>
                new AuctionJournalLoggingAdapter(logger, timer, clock, announcer),
            [LOGGER, BIDDING_TIMER, BIDDING_CLOCK, ANNOUNCER],
        )
        .inSingletonScope();
};
