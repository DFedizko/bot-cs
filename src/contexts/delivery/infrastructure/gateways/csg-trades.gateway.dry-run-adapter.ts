import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { Logger } from "@/packages/application/logger";
import type { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { CsgTradesGateway, TradeStatusDTO } from "../../application/csg-trades.gateway";

const MARK_RECEIVED = "mark_received";
const DISPUTE = "dispute";

export class CsgTradesGatewayDryRunAdapter implements CsgTradesGateway {
    constructor(
        private readonly gateway: CsgTradesGateway,
        private readonly logger: Logger,
    ) {}

    async markAsReceived(tradeOfferId: number): Promise<void> {
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, { action: MARK_RECEIVED, tradeOfferId });
    }

    async dispute(tradeOfferId: number): Promise<void> {
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, { action: DISPUTE, tradeOfferId });
    }

    getTradeStatus(tradeId: number): Promise<TradeStatusDTO> {
        return this.gateway.getTradeStatus(tradeId);
    }

    findOutcome(tradeId: number): Promise<PurchaseOutcome | undefined> {
        return this.gateway.findOutcome(tradeId);
    }
}
