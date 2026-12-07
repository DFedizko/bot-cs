import type { CommandBus } from "@/packages/application/command-bus";
import type { SaleOfferWatch, WatchedSaleOffer } from "../../application/sale-offer-watch";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import type { CsgDeliveryWsClient } from "../ws/csgoempire/csg-delivery.ws-client";
import type { DepositStatusUpdate, SaleTradeStatusEvent } from "../ws/csgoempire/trade-status";

const TRADE_STATUS = "trade_status";
const DEPOSIT = "deposit";

export class SaleTradeStatusWsController {
    constructor(
        wsClient: CsgDeliveryWsClient,
        private readonly watch: SaleOfferWatch,
        private readonly commandBus: CommandBus,
    ) {
        wsClient.on(TRADE_STATUS, (updates: unknown) => this.handleUpdates(updates));
    }

    private handleUpdates(updates: unknown): Promise<void> {
        if (!Array.isArray(updates)) return Promise.resolve();
        return this.followedOffersOf(updates).reduce(
            (previous, offer) => previous.then(() => this.commandBus.dispatch(new CheckSaleOfferCommand(offer))),
            Promise.resolve(),
        );
    }

    private followedOffersOf(updates: SaleTradeStatusEvent): WatchedSaleOffer[] {
        return updates
            .filter((update): update is DepositStatusUpdate => update?.type === DEPOSIT)
            .flatMap((update) => this.watch.find(update.data?.id) ?? []);
    }
}
