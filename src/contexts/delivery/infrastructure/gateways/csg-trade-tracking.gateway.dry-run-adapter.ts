import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { Logger } from "@/packages/application/logger";
import type {
    TradeTrackingGateway,
    TradeTrackingStatusDTO,
} from "../../application/renew-trade-tracking/trade-tracking.gateway";
import type { Clock } from "../tracking/clock";

const RENEW_TRACKING = "renew_trade_tracking";
const TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

export class CsgTradeTrackingGatewayDryRunAdapter implements TradeTrackingGateway {
    private wouldBeExpiryMs?: number;

    constructor(
        private readonly gateway: TradeTrackingGateway,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    async getStatus(): Promise<TradeTrackingStatusDTO> {
        const status = await this.gateway.getStatus();
        if (this.wouldBeExpiryMs === undefined) return status;
        return { ...status, hasToken: true, expiresAtMs: this.wouldBeExpiryMs };
    }

    async updateToken(): Promise<void> {
        this.wouldBeExpiryMs = this.clock.now() + TOKEN_LIFETIME_MS;
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, { action: RENEW_TRACKING });
    }
}
