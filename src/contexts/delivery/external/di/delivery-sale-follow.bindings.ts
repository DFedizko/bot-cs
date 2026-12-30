import type { ContainerModuleLoadOptions, ResolutionContext } from "inversify";
import {
    ASYNC_EVENT_BUS,
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    COMMAND_HANDLER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { EventBus } from "@/packages/application/event-bus";
import type { SaleTradesGateway } from "../../application/sale-trades.gateway";
import type { SaleOffersGateway } from "../../application/sale-offers.gateway";
import type { SaleClock } from "../../application/sale-clock";
import { CheckSaleOfferCommandHandler } from "../../application/check-sale-offer/check-sale-offer.command-handler";
import { SaleResender } from "../../application/check-sale-offer/sale-resender";
import { ResumeSalesCommandHandler } from "../../application/resume-sales/resume-sales.command-handler";
import type { SaleOfferWatch } from "../../application/sale-offer-watch";
import { FollowSaleOfferCommandHandler } from "../../application/follow-sale-offer/follow-sale-offer.command-handler";
import { OnSaleOfferSentFollow } from "../../application/follow-sale-offer/on-sale-offer-sent-follow";
import { SaleOfferWatchSchedulerAdapter } from "../../infrastructure/tracking/sale-offer-watch.scheduler-adapter";
import type { Scheduler } from "../../infrastructure/tracking/scheduler";
import { SaleOffersStartupController } from "../../infrastructure/controllers/sale-offers.startup-controller";
import { SaleTradeStatusWsController } from "../../infrastructure/controllers/sale-trade-status.ws-controller";
import type { CsgDeliveryWsClient } from "../../infrastructure/ws/csgoempire/csg-delivery.ws-client";
import {
    CHECK_SALE_OFFER_HANDLER,
    CSG_DELIVERY_WS_CLIENT,
    SALE_TRADE_STATUS_CONTROLLER,
    SALE_OFFERS_STARTUP_CONTROLLER,
    RESUME_SALES_HANDLER,
    CLOCK,
    DELIVERY_COMMAND_BUS,
    SALE_CLOCK,
    SALE_OFFERS,
    SALE_RESENDER,
    SALE_TRADES,
    FOLLOW_SALE_OFFER_HANDLER,
    ON_SALE_OFFER_SENT,
    SALE_OFFER_WATCH,
    SCHEDULER,
} from "./delivery.identifiers";

export class DeliverySaleFollowBindings {
    static bindAll(options: ContainerModuleLoadOptions): void {
        DeliverySaleFollowBindings.bindWatch(options);
        DeliverySaleFollowBindings.bindFollow(options);
        DeliverySaleFollowBindings.bindCheck(options);
        DeliverySaleFollowBindings.bindResume(options);
        DeliverySaleFollowBindings.bindControllers(options);
        options.bind(COMMAND_HANDLER).toService(FOLLOW_SALE_OFFER_HANDLER);
        options.bind(COMMAND_HANDLER).toService(CHECK_SALE_OFFER_HANDLER);
        options.bind(COMMAND_HANDLER).toService(RESUME_SALES_HANDLER);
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

    private static bindControllers({ bind }: ContainerModuleLoadOptions): void {
        bind(SALE_TRADE_STATUS_CONTROLLER)
            .toResolvedValue(
                (wsClient: CsgDeliveryWsClient, watch: SaleOfferWatch, commandBus: CommandBus) =>
                    new SaleTradeStatusWsController(wsClient, watch, commandBus),
                [CSG_DELIVERY_WS_CLIENT, SALE_OFFER_WATCH, DELIVERY_COMMAND_BUS],
            )
            .inSingletonScope();
        bind(SALE_OFFERS_STARTUP_CONTROLLER)
            .toResolvedValue(
                (scheduler: Scheduler, commandBus: CommandBus, logger: Logger) =>
                    new SaleOffersStartupController(scheduler, commandBus, logger),
                [SCHEDULER, DELIVERY_COMMAND_BUS, LOGGER],
            )
            .inSingletonScope();
    }

    private static bindResume({ bind }: ContainerModuleLoadOptions): void {
        bind(RESUME_SALES_HANDLER)
            .toDynamicValue(
                (context: ResolutionContext) =>
                    new ResumeSalesCommandHandler(
                        {
                            trades: context.get(SALE_TRADES),
                            offers: context.get(SALE_OFFERS),
                            clock: context.get(SALE_CLOCK),
                        },
                        () => context.get(DELIVERY_COMMAND_BUS),
                        context.get(LOGGER),
                    ),
            )
            .inSingletonScope();
    }

    private static bindCheck({ bind }: ContainerModuleLoadOptions): void {
        bind(SALE_RESENDER)
            .toDynamicValue(
                (context: ResolutionContext) =>
                    new SaleResender(
                        () => context.get(DELIVERY_COMMAND_BUS),
                        context.get(SALE_OFFER_WATCH),
                        context.get(SALE_CLOCK),
                        context.get(LOGGER),
                    ),
            )
            .inSingletonScope();
        bind(CHECK_SALE_OFFER_HANDLER)
            .toResolvedValue(DeliverySaleFollowBindings.createCheck, [
                SALE_TRADES,
                SALE_OFFERS,
                SALE_CLOCK,
                SALE_OFFER_WATCH,
                SALE_RESENDER,
                ASYNC_EVENT_BUS,
                LOGGER,
            ])
            .inSingletonScope();
    }

    private static createCheck(
        trades: SaleTradesGateway,
        offers: SaleOffersGateway,
        clock: SaleClock,
        watch: SaleOfferWatch,
        resender: SaleResender,
        eventBus: EventBus,
        logger: Logger,
    ): CheckSaleOfferCommandHandler {
        return new CheckSaleOfferCommandHandler({ trades, offers, clock, watch }, resender, eventBus, logger);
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
