import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TrackAuctionUpdateCommand } from "./track-auction-update.command";
import type { AccountRepository } from "../account.repository";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import type { Account } from "../../domain/account/account";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import type { AuctionJournal } from "../auction-journal";
import type { RivalBidAnswerer } from "./rival-bid.answerer";

export class TrackAuctionUpdateCommandHandler implements CommandHandler<TrackAuctionUpdateCommand> {
    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly participations: AuctionParticipationRepository,
        private readonly rivalBids: RivalBidAnswerer,
        private readonly journal: AuctionJournal,
    ) {}

    subscribedTo(): string {
        return TrackAuctionUpdateCommand.COMMAND_NAME;
    }

    async handle(command: TrackAuctionUpdateCommand): Promise<void> {
        const { auctionId, bidderId, value, endsAt, numberOfBids } = command;
        this.journal.changed({ auctionId, bidderId, value, endsAt, numberOfBids });
        await this.answerRival(command);
        await this.followEnd(auctionId, endsAt);
    }

    private async answerRival({ auctionId, accountId, bidderId, value, endsAt }: TrackAuctionUpdateCommand) {
        const accounts = await this.accountRepository.findMany();
        const accountWithReservation = this.findAccountWithReservation(accounts, auctionId);
        if (!accountWithReservation) return;
        if (this.outbidFromSomeAccount(accounts, bidderId)) return;
        await this.rivalBids.answer({ auctionId, accountId, bidderId, value, endsAt }, accountWithReservation);
    }

    private findAccountWithReservation(accounts: Account[], reservationId: number): Account | undefined {
        return accounts.find((account) => account.hasReservationFor(reservationId));
    }

    private outbidFromSomeAccount(accounts: Account[], bidderId: number): boolean {
        return accounts.some((account) => account.isMe(bidderId));
    }

    private async followEnd(auctionId: number, endsAt: number): Promise<void> {
        const participation = await this.participations.findByAuctionId(new AuctionId(auctionId));
        if (participation?.extendTo(endsAt)) await this.participations.save(participation);
    }
}
