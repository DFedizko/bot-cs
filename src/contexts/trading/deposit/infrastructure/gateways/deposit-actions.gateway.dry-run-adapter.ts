import type { Logger } from "@/packages/application/logger";
import type { DepositActionsGateway, DepositItemDTO } from "../../application/deposit-actions.gateway";

const DRY_RUN = "Dry run: skipped";

export class DepositActionsGatewayDryRunAdapter implements DepositActionsGateway {
    constructor(private readonly logger: Logger) {}

    async deposit(items: DepositItemDTO[]): Promise<void> {
        const listed = items.map(({ itemId, coinValue }) => `item "${itemId}" for ${coinValue}`).join(", ");
        this.logger.log(`${DRY_RUN} depositing ${listed}`);
    }

    async updatePrice(depositId: number, coinValue: number): Promise<void> {
        this.logger.log(`${DRY_RUN} changing the price of deposit "${depositId}" to ${coinValue}`);
    }

    async cancel(depositId: number): Promise<void> {
        this.logger.log(`${DRY_RUN} cancelling deposit "${depositId}"`);
    }

    async sellNow(depositId: number): Promise<void> {
        this.logger.log(`${DRY_RUN} selling deposit "${depositId}" now`);
    }

    async markAsSent(depositId: number): Promise<void> {
        this.logger.log(`${DRY_RUN} marking deposit "${depositId}" as sent`);
    }
}
