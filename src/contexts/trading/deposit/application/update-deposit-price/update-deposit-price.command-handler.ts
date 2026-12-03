import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { DepositActionsGateway } from "../deposit-actions.gateway";
import type { OwnAccount } from "../own-account";
import { UpdateDepositPriceCommand } from "./update-deposit-price.command";

export class UpdateDepositPriceCommandHandler implements CommandHandler<UpdateDepositPriceCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly gateway: DepositActionsGateway,
    ) {}

    subscribedTo(): string {
        return UpdateDepositPriceCommand.COMMAND_NAME;
    }

    async handle(command: UpdateDepositPriceCommand): Promise<void> {
        this.ownAccount.verify(command.accountId);
        await this.gateway.updatePrice(command.depositId, command.coinValue);
    }
}
