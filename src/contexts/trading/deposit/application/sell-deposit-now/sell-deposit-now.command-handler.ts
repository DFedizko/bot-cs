import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { DepositActionsGateway } from "../deposit-actions.gateway";
import type { OwnAccount } from "../own-account";
import { SellDepositNowCommand } from "./sell-deposit-now.command";

export class SellDepositNowCommandHandler implements CommandHandler<SellDepositNowCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly gateway: DepositActionsGateway,
    ) {}

    subscribedTo(): string {
        return SellDepositNowCommand.COMMAND_NAME;
    }

    async handle(command: SellDepositNowCommand): Promise<void> {
        this.ownAccount.verify(command.accountId);
        await this.gateway.sellNow(command.depositId);
    }
}
