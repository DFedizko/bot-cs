import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import type { OwnAccount } from "../own-account";
import type { SaleProgress } from "../sale-progress";
import { AnnounceDepositCreditCommand } from "./announce-deposit-credit.command";

export class AnnounceDepositCreditCommandHandler implements CommandHandler<AnnounceDepositCreditCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly progress: SaleProgress,
        private readonly eventBus: EventBus,
    ) {}

    subscribedTo(): string {
        return AnnounceDepositCreditCommand.COMMAND_NAME;
    }

    async handle({ accountId, depositId, coinValue }: AnnounceDepositCreditCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        if (!this.progress.claimCredit(depositId)) return;
        try {
            await this.eventBus.publish([new DepositCreditedEvent({ accountId, depositId, coinValue })]);
        } catch (error: unknown) {
            this.progress.releaseCredit(depositId);
            throw error;
        }
    }
}
