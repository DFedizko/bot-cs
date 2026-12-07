import type { ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_BUS,
    ASYNC_EVENT_LISTENER,
    COMMAND_HANDLER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { SaleTradesGateway } from "../../application/sale-trades.gateway";
import type { SaleOffersGateway } from "../../application/sale-offers.gateway";
import type { SaleInventoryGateway } from "../../application/send-sale-offer/sale-inventory.gateway";
import type { SaleClock } from "../../application/sale-clock";
import { SendSaleOfferCommandHandler } from "../../application/send-sale-offer/send-sale-offer.command-handler";
import { OnItemSoldSendOffer } from "../../application/send-sale-offer/on-item-sold-send-offer";
import { SaleTradesGatewayAdapter } from "../../infrastructure/gateways/sale-trades.gateway.adapter";
import type { CsgDeliveryHttp } from "../../infrastructure/http/csgoempire/csg-delivery.http";
import { DeliverySaleFollowBindings } from "./delivery-sale-follow.bindings";
import {
    CLOCK,
    CSG_DELIVERY_HTTP,
    DELIVERY_COMMAND_BUS,
    ON_ITEM_SOLD,
    SALE_CLOCK,
    SALE_INVENTORY,
    SALE_OFFERS,
    SALE_TRADES,
    SEND_SALE_OFFER_HANDLER,
} from "./delivery.identifiers";

export class DeliverySaleBindings {
    static bindAll(options: ContainerModuleLoadOptions): void {
        DeliverySaleBindings.bindPorts(options);
        DeliverySaleBindings.bindSendOffer(options);
        DeliverySaleFollowBindings.bindAll(options);
        options.bind(COMMAND_HANDLER).toService(SEND_SALE_OFFER_HANDLER);
        options.bind(ASYNC_EVENT_LISTENER).toService(ON_ITEM_SOLD);
    }

    private static bindPorts({ bind }: ContainerModuleLoadOptions): void {
        bind(SALE_TRADES)
            .toResolvedValue((http: CsgDeliveryHttp) => new SaleTradesGatewayAdapter(http), [CSG_DELIVERY_HTTP])
            .inSingletonScope();
        bind(SALE_INVENTORY).toService(SALE_OFFERS);
        bind(SALE_CLOCK).toService(CLOCK);
    }

    private static bindSendOffer({ bind }: ContainerModuleLoadOptions): void {
        bind(SEND_SALE_OFFER_HANDLER)
            .toResolvedValue(DeliverySaleBindings.createSendOffer, [
                SALE_TRADES,
                SALE_OFFERS,
                SALE_INVENTORY,
                SALE_CLOCK,
                ASYNC_EVENT_BUS,
                LOGGER,
            ])
            .inSingletonScope();
        bind(ON_ITEM_SOLD)
            .toResolvedValue((commandBus: CommandBus) => new OnItemSoldSendOffer(commandBus), [DELIVERY_COMMAND_BUS])
            .inSingletonScope();
    }

    private static createSendOffer(
        trades: SaleTradesGateway,
        offers: SaleOffersGateway,
        inventory: SaleInventoryGateway,
        clock: SaleClock,
        eventBus: EventBus,
        logger: Logger,
    ): SendSaleOfferCommandHandler {
        return new SendSaleOfferCommandHandler({ trades, offers, inventory, clock }, eventBus, logger);
    }
}
