import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { AccountSynchronizer } from "./account.synchronizer";
import { SynchronizeAccountCommand } from "./synchronize-account.command";

export class SynchronizeAccountCommandHandler implements CommandHandler<SynchronizeAccountCommand> {
    constructor(private readonly synchronizer: AccountSynchronizer) {}

    subscribedTo(): string {
        return SynchronizeAccountCommand.COMMAND_NAME;
    }

    async handle({ accountId, accountName: name, balance }: SynchronizeAccountCommand): Promise<void> {
        const account = await this.synchronizer.read({ accountId, name, balance });
        await this.synchronizer.store(account);
    }
}
