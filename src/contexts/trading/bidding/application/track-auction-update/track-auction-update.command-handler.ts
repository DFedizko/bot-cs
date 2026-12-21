import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TrackAuctionUpdateCommand } from "./track-auction-update.command";
import type { AccountRepository } from "../account.repository";
import type { EventBus } from "@/packages/application/event-bus";
import { OutbidEvent } from "./outbid.event";
import type { Account } from "../../domain/account/account";
import type { Logger } from "@/packages/application/logger";
import type { AuctionJournal } from "../auction-journal";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";

export class TrackAuctionUpdateCommandHandler implements CommandHandler<TrackAuctionUpdateCommand> {
    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
        private readonly journal: AuctionJournal,
    ) {}

    subscribedTo(): string {
        return TrackAuctionUpdateCommand.COMMAND_NAME;
    }

    async handle(command: TrackAuctionUpdateCommand): Promise<void> {
        const { auctionId, accountId, bidderId, value, endsAt } = command;
        this.journal.changed({ auctionId, bidderId, value, endsAt });
        const accounts = await this.accountRepository.findMany();
        const accountWithReservation = this.findAccountWithReservation(accounts, auctionId);
        if (!accountWithReservation) return;
        if (this.outbidFromSomeAccount(accounts, bidderId)) return;
        accountWithReservation.refundFor(auctionId);
        await this.accountRepository.save(accountWithReservation);
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_OUTBID, { depositId: auctionId, rivalBid: value, bidderId });
        await this.eventBus.publish([new OutbidEvent({ auctionId, accountId, value, endsAt })]);
    }

    private findAccountWithReservation(accounts: Account[], reservationId: number): Account | undefined {
        return accounts.find((account) => account.hasReservationFor(reservationId));
    }

    private outbidFromSomeAccount(accounts: Account[], bidderId: number): boolean {
        return accounts.some((account) => account.isMe(bidderId));
    }
}
