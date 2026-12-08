import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { SaleOfferWatch } from "../sale-offer-watch";
import { FollowSaleOfferCommand } from "./follow-sale-offer.command";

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
            this.logger.log(`Following sale offer "${tradeOfferId}" of deposit "${depositId}" until it ends`);
    }
}
