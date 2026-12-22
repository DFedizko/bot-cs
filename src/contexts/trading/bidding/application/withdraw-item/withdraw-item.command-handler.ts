import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { Account } from "../../domain/account/account";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import { WithdrawItemCommand } from "./withdraw-item.command";
import type { WithdrawalDTO, WithdrawalGateway } from "./withdrawal.gateway";
import { WithdrawalRejectedError } from "./withdrawal-rejected.error";
import { ItemWithdrawnEvent } from "./item-withdrawn.event";

export class WithdrawItemCommandHandler implements CommandHandler<WithdrawItemCommand> {
    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly withdrawalGateway: WithdrawalGateway,
        private readonly logger: Logger,
        private readonly eventBus: EventBus,
        private readonly changes: AccountChanges,
    ) {}

    subscribedTo(): string {
        return WithdrawItemCommand.COMMAND_NAME;
    }

    async handle(command: WithdrawItemCommand): Promise<void> {
        await this.changes.during(() => this.buy(command));
    }

    private async buy(command: WithdrawItemCommand): Promise<void> {
        const account = await this.accountRepository.findById(new AccountId(command.accountId));
        if (!account) throw new AccountNotFoundError(command.accountId);
        if (!account.covers(command.value))
            return this.logger.warn(BIDDING_LOG_EVENTS.WITHDRAWAL_UNAFFORDABLE, {
                ...this.describe(command),
                availableBalance: account.getAvailableAmount(),
            });
        account.reserveFor(command.itemId, command.value);
        await this.accountRepository.save(account);
        const withdrawal = await this.withdraw(account, command);
        await this.eventBus.publish([
            new ItemWithdrawnEvent({
                itemId: command.itemId,
                accountId: command.accountId,
                value: command.value,
                tradeId: withdrawal.tradeId,
                tradeOfferId: withdrawal.tradeOfferId,
            }),
        ]);
    }

    private async withdraw(account: Account, command: WithdrawItemCommand): Promise<WithdrawalDTO> {
        try {
            return await this.withdrawalGateway.withdraw(command.itemId, command.value);
        } catch (error: unknown) {
            if (!(error instanceof WithdrawalRejectedError)) return this.confirmWithdrawal(account, command, error);
            await this.refund(account, command.itemId);
            throw error;
        }
    }

    private async confirmWithdrawal(
        account: Account,
        command: WithdrawItemCommand,
        withdrawError: unknown,
    ): Promise<WithdrawalDTO> {
        const withdrawal = await this.findWithdrawal(command, withdrawError);
        if (withdrawal) {
            this.logger.info(BIDDING_LOG_EVENTS.WITHDRAWAL_CONFIRMED, this.describe(command));
            return withdrawal;
        }
        this.logger.warn(BIDDING_LOG_EVENTS.WITHDRAWAL_NOT_MADE, this.describe(command), withdrawError);
        await this.refund(account, command.itemId);
        throw withdrawError;
    }

    private async findWithdrawal(
        command: WithdrawItemCommand,
        withdrawError: unknown,
    ): Promise<WithdrawalDTO | undefined> {
        try {
            return await this.withdrawalGateway.findWithdrawal(command.itemId);
        } catch {
            this.logger.error(BIDDING_LOG_EVENTS.WITHDRAWAL_UNCONFIRMED, this.describe(command), withdrawError);
            throw withdrawError;
        }
    }

    private describe(command: WithdrawItemCommand) {
        return { depositId: command.itemId, value: command.value };
    }

    private async refund(account: Account, itemId: number): Promise<void> {
        account.refundFor(itemId);
        await this.accountRepository.save(account);
    }
}
