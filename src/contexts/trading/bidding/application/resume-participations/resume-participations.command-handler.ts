import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import type { AccountRepository } from "../account.repository";
import type { AuctionJournal } from "../auction-journal";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { ParticipationEnder } from "../end-auction-participation/participation.ender";
import type { AuctionDTO, AuctionGateway } from "../place-bid/auction.gateway";
import type { RivalBidAnswerer } from "../track-auction-update/rival-bid.answerer";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import { ResumeParticipationsCommand } from "./resume-participations.command";

export class ResumeParticipationsCommandHandler implements CommandHandler<ResumeParticipationsCommand> {
    constructor(
        private readonly accounts: AccountRepository,
        private readonly participations: AuctionParticipationRepository,
        private readonly auctions: AuctionGateway,
        private readonly rivalBids: RivalBidAnswerer,
        private readonly ender: ParticipationEnder,
        private readonly journal: AuctionJournal,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return ResumeParticipationsCommand.COMMAND_NAME;
    }

    async handle({ accountId }: ResumeParticipationsCommand): Promise<void> {
        const stored = await this.participations.findManyByAccountId(new AccountId(accountId));
        if (stored.length === 0) return;
        const active = new Map((await this.auctions.getActiveAuctions()).map((auction) => [auction.id, auction]));
        await this.endMissed(stored.filter((participation) => !active.has(participation.getId())));
        await Promise.all(stored.map((participation) => this.resume(participation, active.get(participation.getId()))));
    }

    private async endMissed(unlisted: AuctionParticipation[]): Promise<void> {
        const now = this.clock.now();
        const over = unlisted.filter((participation) => participation.isOverAt(now));
        await this.ender.endAll(over, ParticipationEnding.EXPIRED);
    }

    private async resume(participation: AuctionParticipation, auction?: AuctionDTO): Promise<void> {
        if (!auction) return;
        const endsAt = auction.endsAt.getTime();
        participation.extendTo(endsAt);
        this.announce(participation, auction);
        await this.answerRival(participation.getAccountId(), auction);
        await this.followEnd(auction.id, endsAt);
    }

    private announce(participation: AuctionParticipation, auction: AuctionDTO): void {
        const { auctionId, ...resumed } = participation.toPrimitives();
        const { highestBid, bidderId, numberOfBids, itemName } = auction;
        this.journal.resumed({ auctionId, ...resumed, highestBid, bidderId, numberOfBids, itemName });
        this.logger.info(BIDDING_LOG_EVENTS.PARTICIPATION_RESUMED, { depositId: auctionId, ...resumed });
    }

    private async answerRival(accountId: number, auction: AuctionDTO): Promise<void> {
        const accounts = await this.accounts.findMany();
        const account = accounts.find((known) => known.isMe(accountId));
        const { id: auctionId, bidderId, highestBid: value } = auction;
        if (!account || accounts.some((known) => known.isMe(bidderId))) return;
        await this.rivalBids.answer(
            { auctionId, accountId, bidderId, value, endsAt: auction.endsAt.getTime() },
            account,
        );
    }

    private async followEnd(auctionId: number, endsAt: number): Promise<void> {
        const participation = await this.participations.findByAuctionId(new AuctionId(auctionId));
        if (participation?.extendTo(endsAt)) await this.participations.save(participation);
    }
}
