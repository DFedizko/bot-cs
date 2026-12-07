import type { ContainerModuleLoadOptions } from "inversify";
import { COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { SaleOfferWatchSchedulerAdapter } from "../../infrastructure/tracking/sale-offer-watch.scheduler-adapter";
import type { Clock } from "../../infrastructure/tracking/clock";
import type { Scheduler } from "../../infrastructure/tracking/scheduler";
import { CLOCK, SALE_OFFER_WATCH, SCHEDULER } from "./delivery.identifiers";

export class DeliverySaleFollowBindings {
    static bindAll(options: ContainerModuleLoadOptions): void {
        DeliverySaleFollowBindings.bindWatch(options);
    }

    private static bindWatch({ bind }: ContainerModuleLoadOptions): void {
        bind(SALE_OFFER_WATCH)
            .toResolvedValue(
                (scheduler: Scheduler, commandBus: CommandBus, clock: Clock, logger: Logger) =>
                    new SaleOfferWatchSchedulerAdapter(scheduler, commandBus, clock, logger),
                [SCHEDULER, COMMAND_BUS, CLOCK, LOGGER],
            )
            .inSingletonScope();
    }
}
