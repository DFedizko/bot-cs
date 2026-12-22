import type { Clock } from "@/packages/application/clock";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { Account } from "../../domain/account/account";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { AccountSnapshotGateway } from "./account-snapshot.gateway";
import type { AccountSynchronizer } from "./account.synchronizer";
import { OutbidMissedEvent } from "./outbid-missed.event";
import { ResynchronizeAccountCommand } from "./resynchronize-account.command";

export class ResynchronizeAccountCommandHandler implements CommandHandler<ResynchronizeAccountCommand> {
    static readonly MAX_ATTEMPTS = 3;
    private static readonly LAST_ATTEMPT = 1;

    constructor(
        private readonly snapshots: AccountSnapshotGateway,
        private readonly synchronizer: AccountSynchronizer,
        private readonly accounts: AccountRepository,
        private readonly participations: AuctionParticipationRepository,
        private readonly changes: AccountChanges,
        private readonly eventBus: EventBus,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return ResynchronizeAccountCommand.COMMAND_NAME;
    }

    async handle({ accountId }: ResynchronizeAccountCommand): Promise<void> {
        await this.attempt(accountId, ResynchronizeAccountCommandHandler.MAX_ATTEMPTS);
    }

    private async attempt(accountId: number, attemptsLeft: number): Promise<void> {
        if (attemptsLeft === 0) return this.logger.warn(BIDDING_LOG_EVENTS.ACCOUNT_SYNC_POSTPONED, { accountId });
        const mark = this.changes.mark();
        const snapshot = await this.snapshots.current();
        if (snapshot.accountId !== accountId)
            return this.logger.debug(BIDDING_LOG_EVENTS.ACCOUNT_SYNC_IGNORED, { accountId });
        const fresh = await this.synchronizer.read(snapshot);
        const current = await this.accounts.findById(new AccountId(accountId));
        const dropsLiveBid = await this.dropsLiveBid(fresh, current);
        const isLastAttempt = attemptsLeft === ResynchronizeAccountCommandHandler.LAST_ATTEMPT;
        if (dropsLiveBid && isLastAttempt) await this.eventBus.publish([new OutbidMissedEvent({ accountId })]);
        if (dropsLiveBid || !this.changes.unchangedSince(mark)) return this.attempt(accountId, attemptsLeft - 1);
        await this.synchronizer.store(fresh, current);
    }

    private async dropsLiveBid(fresh: Account, current?: Account): Promise<boolean> {
        const now = this.clock.now();
        const participations = await this.participations.findManyByAccountId(new AccountId(fresh.getId()));
        return participations
            .filter((participation) => !participation.isOverAt(now))
            .map((participation) => participation.getId())
            .some((auctionId) => current?.hasReservationFor(auctionId) && !fresh.hasReservationFor(auctionId));
    }
}
