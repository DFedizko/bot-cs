import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { DepositActionsGateway } from "../deposit-actions.gateway";
import type { OwnAccount } from "../own-account";
import { CancelDepositCommand } from "./cancel-deposit.command";

export class CancelDepositCommandHandler implements CommandHandler<CancelDepositCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly gateway: DepositActionsGateway,
    ) {}

    subscribedTo(): string {
        return CancelDepositCommand.COMMAND_NAME;
    }

    async handle(command: CancelDepositCommand): Promise<void> {
        this.ownAccount.verify(command.accountId);
        await this.gateway.cancel(command.depositId);
    }
}
