import type { ContainerModuleLoadOptions } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import type { Logger } from "@/packages/application/logger";
import type { Clock } from "@/packages/application/clock";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { TimerTimeoutAdapter } from "@/packages/external/scheduling/timer.timeout-adapter";
import { ClockSystemAdapter } from "@/packages/external/clock/clock.system-adapter";
import { EvaluationTallyLoggingAdapter } from "../../infrastructure/observability/evaluation-tally.logging-adapter";
import { AuctionJournalLoggingAdapter } from "../../infrastructure/observability/auction-journal.logging-adapter";
import { AUCTION_JOURNAL, BIDDING_CLOCK, BIDDING_TIMER, EVALUATION_TALLY } from "./bidding.identifiers";

export const bindBiddingObservability = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(BIDDING_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(BIDDING_CLOCK)
        .toResolvedValue(() => new ClockSystemAdapter())
        .inSingletonScope();
    bind(EVALUATION_TALLY)
        .toResolvedValue(
            (logger: Logger, timer: Timer) => new EvaluationTallyLoggingAdapter(logger, timer),
            [LOGGER, BIDDING_TIMER],
        )
        .inSingletonScope();
    bind(AUCTION_JOURNAL)
        .toResolvedValue(
            (logger: Logger, timer: Timer, clock: Clock) => new AuctionJournalLoggingAdapter(logger, timer, clock),
            [LOGGER, BIDDING_TIMER, BIDDING_CLOCK],
        )
        .inSingletonScope();
};
