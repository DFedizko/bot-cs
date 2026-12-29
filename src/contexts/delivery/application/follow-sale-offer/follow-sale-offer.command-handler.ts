import { SALE_LOG_EVENTS } from "../sale.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { SaleOfferWatch } from "../sale-offer-watch";
import { FollowSaleOfferCommand, type KnownTrade } from "./follow-sale-offer.command";

export class FollowSaleOfferCommandHandler implements CommandHandler<FollowSaleOfferCommand> {
    constructor(
        private readonly watch: SaleOfferWatch,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return FollowSaleOfferCommand.COMMAND_NAME;
    }

    async handle(command: FollowSaleOfferCommand): Promise<void> {
        const { accountId, depositId, tradeOfferId } = command.toIdentity();
        if (this.watch.watch({ accountId, depositId, tradeOfferId }))
            this.logger.info(SALE_LOG_EVENTS.FOLLOWING, { accountId, depositId, tradeOfferId });
        if (command.knownTrade) this.remember(depositId, command.knownTrade);
    }

    private remember(depositId: number, { phase, expiresAt }: KnownTrade): void {
        this.watch.reportPhase(depositId, phase);
        if (expiresAt !== undefined) this.watch.reportDeadline(depositId, Date.parse(expiresAt));
    }
}
