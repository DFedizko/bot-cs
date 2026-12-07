import type { ContainerModuleLoadOptions, ResolutionContext } from "inversify";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    COMMAND_HANDLER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { SaleOfferWatch } from "../../application/sale-offer-watch";
import { FollowSaleOfferCommandHandler } from "../../application/follow-sale-offer/follow-sale-offer.command-handler";
import { OnSaleOfferSentFollow } from "../../application/follow-sale-offer/on-sale-offer-sent-follow";
import { SaleOfferWatchSchedulerAdapter } from "../../infrastructure/tracking/sale-offer-watch.scheduler-adapter";
import {
    CLOCK,
    DELIVERY_COMMAND_BUS,
    FOLLOW_SALE_OFFER_HANDLER,
    ON_SALE_OFFER_SENT,
    SALE_OFFER_WATCH,
    SCHEDULER,
} from "./delivery.identifiers";

export class DeliverySaleFollowBindings {
    static bindAll(options: ContainerModuleLoadOptions): void {
        DeliverySaleFollowBindings.bindWatch(options);
        DeliverySaleFollowBindings.bindFollow(options);
        options.bind(COMMAND_HANDLER).toService(FOLLOW_SALE_OFFER_HANDLER);
        options.bind(ASYNC_EVENT_LISTENER).toService(ON_SALE_OFFER_SENT);
    }

    private static bindWatch({ bind }: ContainerModuleLoadOptions): void {
        bind(SALE_OFFER_WATCH)
            .toDynamicValue(
                (context: ResolutionContext) =>
                    new SaleOfferWatchSchedulerAdapter(
                        context.get(SCHEDULER),
                        () => context.get(COMMAND_BUS),
                        context.get(CLOCK),
                        context.get(LOGGER),
                    ),
            )
            .inSingletonScope();
    }

    private static bindFollow({ bind }: ContainerModuleLoadOptions): void {
        bind(FOLLOW_SALE_OFFER_HANDLER)
            .toResolvedValue(
                (watch: SaleOfferWatch, logger: Logger) => new FollowSaleOfferCommandHandler(watch, logger),
                [SALE_OFFER_WATCH, LOGGER],
            )
            .inSingletonScope();
        bind(ON_SALE_OFFER_SENT)
            .toResolvedValue((commandBus: CommandBus) => new OnSaleOfferSentFollow(commandBus), [DELIVERY_COMMAND_BUS])
            .inSingletonScope();
    }
}
