import type { Delivery } from "../../domain/delivery/delivery";
import { OfferMatcher } from "../../domain/offer-verification/offer-matcher";
import { OfferVerificationPolicy } from "../../domain/offer-verification/offer-verification-policy";
import { ReceivedOffer } from "../../domain/offer-verification/received-offer";
import type { ReceivedOffersGateway } from "../accept-delivery-offer/received-offers.gateway";
import type { SaleClock } from "../sale-clock";
import { DELIVERY_ALERT, DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { CsgTradesGateway } from "../csg-trades.gateway";
import type { DeliveryRepository } from "../delivery.repository";
import { TradeId } from "../../domain/delivery/trade-id";
import { DisputeDeliveryCommand } from "./dispute-delivery.command";

const ARRIVAL_WINDOW_MS = 86_400_000;

export class DisputeDeliveryCommandHandler implements CommandHandler<DisputeDeliveryCommand> {
    constructor(
        private readonly repository: DeliveryRepository,
        private readonly csgTrades: CsgTradesGateway,
        private readonly receivedOffers: ReceivedOffersGateway,
        private readonly clock: SaleClock,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return DisputeDeliveryCommand.COMMAND_NAME;
    }

    async handle(command: DisputeDeliveryCommand): Promise<void> {
        const delivery = await this.repository.getByTradeId(new TradeId(command.tradeId));
        const arrived = delivery.canBeDisputed() ? await this.findArrivedOffer(delivery) : undefined;
        if (!delivery.canBeDisputed())
            return this.logger.info(DELIVERY_LOG_EVENTS.NOT_DISPUTED, {
                tradeId: command.tradeId,
                status: delivery.getStatus(),
            });
        if (arrived) return this.reportArrived(delivery, arrived, command);
        await this.csgTrades.dispute(delivery.getTradeOfferId());
        delivery.dispute();
        await this.repository.save(delivery);
        await this.eventBus.publish(delivery.pullDomainEvents());
        this.logger.error(DELIVERY_LOG_EVENTS.DISPUTED, {
            tradeId: delivery.getTradeId(),
            accountId: delivery.getAccountId(),
            itemName: delivery.getExpectedItem().toPrimitives().marketName,
            deadline: command.deadline,
            alert: DELIVERY_ALERT,
        });
    }

    private async findArrivedOffer(delivery: Delivery): Promise<ReceivedOffer | undefined> {
        const accountId = delivery.getAccountId();
        const accepted = await this.receivedOffers.listAcceptedSince(accountId, this.clock.now() - ARRIVAL_WINDOW_MS);
        const matcher = OfferMatcher.forDelivery(delivery, await this.repository.findByAccount(accountId));
        const policy = OfferVerificationPolicy.forArrivedItem(delivery);
        return matcher.findArrived(
            accepted.map((dto) => ReceivedOffer.create(dto)).filter((offer) => policy.verify(offer).isAccepted()),
        );
    }

    private reportArrived(delivery: Delivery, offer: ReceivedOffer, { deadline }: DisputeDeliveryCommand): void {
        if (delivery.knowsArrival(offer.getId())) return;
        delivery.noteArrival(offer.getId());
        this.logger.warn(DELIVERY_LOG_EVENTS.ALREADY_ARRIVED, {
            tradeId: delivery.getTradeId(),
            accountId: delivery.getAccountId(),
            tradeOfferId: offer.getId(),
            deadline,
        });
    }
}
