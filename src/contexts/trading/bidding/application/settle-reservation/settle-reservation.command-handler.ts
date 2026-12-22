import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import { SettleReservationCommand } from "./settle-reservation.command";

export class SettleReservationCommandHandler implements CommandHandler<SettleReservationCommand> {
    constructor(
        private readonly accounts: AccountRepository,
        private readonly changes: AccountChanges,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return SettleReservationCommand.COMMAND_NAME;
    }

    async handle(command: SettleReservationCommand): Promise<void> {
        await this.changes.during(() => this.settle(command));
    }

    private async settle({ accountId, depositId, outcome }: SettleReservationCommand): Promise<void> {
        const account = await this.accounts.findById(new AccountId(accountId));
        if (!account?.hasReservationFor(depositId)) return;
        if (outcome === PurchaseOutcome.COMPLETED) account.debitFor(depositId);
        else account.refundFor(depositId);
        await this.accounts.save(account);
        const availableBalance = account.getAvailableAmount();
        this.logger.info(BIDDING_LOG_EVENTS.RESERVATION_SETTLED, { depositId, accountId, outcome, availableBalance });
    }
}
