import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { EventListener } from "@/packages/application/event-listener";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import type { AccountSnapshotGateway } from "./account-snapshot.gateway";
import { SynchronizeAccountCommand } from "./synchronize-account.command";

export class OnDepositCreditedSynchronizeAccount implements EventListener<DepositCreditedEvent> {
    constructor(
        private readonly accountSnapshot: AccountSnapshotGateway,
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return DepositCreditedEvent.EVENT_NAME;
    }

    async on(event: DepositCreditedEvent): Promise<void> {
        const { accountId, name, balance } = await this.accountSnapshot.current();
        if (accountId !== event.payload.accountId)
            return this.logger.debug(BIDDING_LOG_EVENTS.ACCOUNT_SYNC_IGNORED, {
                creditedAccountId: event.payload.accountId,
            });
        await this.commandBus.dispatch(new SynchronizeAccountCommand(accountId, name, balance));
    }
}
