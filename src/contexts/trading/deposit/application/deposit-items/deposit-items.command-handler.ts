import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { DepositActionsGateway } from "../deposit-actions.gateway";
import type { OwnAccount } from "../own-account";
import { DepositItemsCommand } from "./deposit-items.command";
import { ItemsDepositedEvent } from "./items-deposited.event";

export class DepositItemsCommandHandler implements CommandHandler<DepositItemsCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly gateway: DepositActionsGateway,
        private readonly eventBus: EventBus,
    ) {}

    subscribedTo(): string {
        return DepositItemsCommand.COMMAND_NAME;
    }

    async handle({ accountId, items }: DepositItemsCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        await this.gateway.deposit([...items]);
        const itemIds = items.map(({ itemId }) => itemId);
        await this.eventBus.publish([new ItemsDepositedEvent({ accountId, itemIds })]);
    }
}
