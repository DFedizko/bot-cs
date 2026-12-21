import { DEPOSIT_LOG_EVENTS } from "../../application/deposit.log-events";
import type { Logger } from "@/packages/application/logger";
import type { DepositActionsGateway, DepositItemDTO } from "../../application/deposit-actions.gateway";

const DEPOSIT = "deposit";
const UPDATE_PRICE = "update_price";
const CANCEL = "cancel";
const SELL_NOW = "sell_now";
const MARK_SENT = "mark_sent";

export class DepositActionsGatewayDryRunAdapter implements DepositActionsGateway {
    constructor(private readonly logger: Logger) {}

    async deposit(items: DepositItemDTO[]): Promise<void> {
        this.logger.info(DEPOSIT_LOG_EVENTS.DRY_RUN, {
            action: DEPOSIT,
            items: items.map(({ itemId, coinValue }) => ({ itemId, coinValue })),
        });
    }

    async updatePrice(depositId: number, coinValue: number): Promise<void> {
        this.logger.info(DEPOSIT_LOG_EVENTS.DRY_RUN, { action: UPDATE_PRICE, depositId, coinValue });
    }

    async cancel(depositId: number): Promise<void> {
        this.logger.info(DEPOSIT_LOG_EVENTS.DRY_RUN, { action: CANCEL, depositId });
    }

    async sellNow(depositId: number): Promise<void> {
        this.logger.info(DEPOSIT_LOG_EVENTS.DRY_RUN, { action: SELL_NOW, depositId });
    }

    async markAsSent(depositId: number): Promise<void> {
        this.logger.info(DEPOSIT_LOG_EVENTS.DRY_RUN, { action: MARK_SENT, depositId });
    }
}
