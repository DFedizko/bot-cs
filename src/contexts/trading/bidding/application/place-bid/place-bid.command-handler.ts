import type { Clock } from "@/packages/application/clock";
import type { AuctionJournal } from "../auction-journal";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { PlaceBidCommand } from "./place-bid.command";
import type { AuctionDTO, AuctionGateway } from "./auction.gateway";
import type { EventBus } from "@/packages/application/event-bus";
import { BidPlacedEvent } from "./bid-placed.event";
import { BidAlreadyPlacedError } from "./bid-already-placed.error";
import { BidRejectedError } from "./bid-rejected.error";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { Account } from "../../domain/account/account";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import type { Logger } from "@/packages/application/logger";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import { EndParticipationsCommand } from "../end-auction-participation/end-participations.command";
import type { CommandBus } from "@/packages/application/command-bus";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";

export class PlaceBidCommandHandler implements CommandHandler<PlaceBidCommand> {
    private static readonly NEXT_BID_ABOVE_MAX = "next_bid_above_max";

    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly auctionParticipationRepository: AuctionParticipationRepository,
        private readonly logger: Logger,
        private readonly auctionGateway: AuctionGateway,
        private readonly eventBus: EventBus,
        private readonly journal: AuctionJournal,
        private readonly clock: Clock,
        private readonly changes: AccountChanges,
        private readonly commandBus: Pick<CommandBus, "dispatch">,
    ) {}

    subscribedTo(): string {
        return PlaceBidCommand.COMMAND_NAME;
    }

    async handle(command: PlaceBidCommand): Promise<void> {
        await this.changes.during(() => this.bid(command));
    }

    private async bid(command: PlaceBidCommand): Promise<void> {
        const account = await this.accountRepository.findById(new AccountId(command.accountId));
        if (!account) throw new AccountNotFoundError(command.accountId);
        if (!account.covers(command.bidValue)) return this.logUnaffordable(account, command);
        account.reserveFor(command.auctionId, command.bidValue);
        await this.accountRepository.save(account);
        const bidPlaced = await this.placeBid(account, command);
        if (!bidPlaced) return;
        await this.participate(command, bidPlaced);
        await this.eventBus.publish([
            new BidPlacedEvent({
                auctionId: bidPlaced.id,
                accountId: command.accountId,
                bidValue: command.bidValue,
                bidderId: bidPlaced.bidderId,
            }),
        ]);
    }

    private logUnaffordable(account: Account, command: PlaceBidCommand): void {
        this.logger.warn(BIDDING_LOG_EVENTS.BID_UNAFFORDABLE, {
            ...this.describeBid(command),
            availableBalance: account.getAvailableAmount(),
        });
    }

    private async participate(command: PlaceBidCommand, bidPlaced: AuctionDTO): Promise<void> {
        try {
            await this.joinOrExtend(command, this.liveEndOf(bidPlaced));
        } catch (error: unknown) {
            this.logger.error(BIDDING_LOG_EVENTS.PARTICIPATION_UNSAVED, this.describeBid(command), error);
        }
    }

    private liveEndOf(bidPlaced: AuctionDTO): number {
        const now = this.clock.now();
        const endsAt = bidPlaced.endsAt.getTime();
        return endsAt > now ? endsAt : now;
    }

    private async joinOrExtend(command: PlaceBidCommand, endsAt: number): Promise<void> {
        const known = await this.auctionParticipationRepository.findByAuctionId(new AuctionId(command.auctionId));
        if (known) return this.extend(known, endsAt);
        if (command.maxBid !== undefined) await this.join(command, command.maxBid, endsAt);
    }

    private async extend(participation: AuctionParticipation, endsAt: number): Promise<void> {
        if (participation.extendTo(endsAt)) await this.auctionParticipationRepository.save(participation);
    }

    private async join(command: PlaceBidCommand, maxBid: number, endsAt: number): Promise<void> {
        const { auctionId, accountId } = command;
        await this.auctionParticipationRepository.save(
            AuctionParticipation.create({ auctionId, accountId, maxBid, endsAt }),
        );
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_JOINED, { ...this.describeBid(command), maxBid });
    }

    private async placeBid(account: Account, command: PlaceBidCommand): Promise<AuctionDTO | void> {
        try {
            return await this.auctionGateway.placeBid(command.auctionId, command.bidValue);
        } catch (error: unknown) {
            if (!(error instanceof BidRejectedError)) return this.confirmBid(account, command, error);
            await this.refund(account, command);
            if (error instanceof BidAlreadyPlacedError) return this.bidAgainOrResign(command, error.nextBid);
            throw error;
        }
    }

    private async bidAgainOrResign(command: PlaceBidCommand, nextBid: number): Promise<void> {
        const { auctionId, accountId } = command;
        if (await this.holdsAuction(auctionId)) return;
        const participation = await this.auctionParticipationRepository.findByAuctionId(new AuctionId(auctionId));
        const maxBid = command.maxBid ?? participation?.getMaxBid();
        if (maxBid === undefined) return;
        if (nextBid <= maxBid)
            return this.bid(new PlaceBidCommand({ auctionId, accountId, bidValue: nextBid, maxBid: command.maxBid }));
        await this.resign(auctionId, nextBid, maxBid);
    }

    private async holdsAuction(auctionId: number): Promise<boolean> {
        const accounts = await this.accountRepository.findMany();
        return accounts.some((account) => account.hasReservationFor(auctionId));
    }

    private async resign(auctionId: number, nextBid: number, maxBid: number): Promise<void> {
        const reason = PlaceBidCommandHandler.NEXT_BID_ABOVE_MAX;
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_LEFT, { depositId: auctionId, reason, nextBid, maxBid });
        this.journal.left(auctionId, reason);
        await this.commandBus.dispatch(new EndParticipationsCommand([auctionId], ParticipationEnding.LEFT));
    }

    private async confirmBid(account: Account, command: PlaceBidCommand, bidError: unknown): Promise<AuctionDTO> {
        const auctions = await this.findActiveAuctions(command, bidError);
        const placedBid = auctions.find((auction) => this.isOurBid(auction, account, command));
        if (placedBid) return this.confirm(command, placedBid);
        this.logger.warn(BIDDING_LOG_EVENTS.BID_NOT_PLACED, this.describeBid(command), bidError);
        await this.refund(account, command);
        throw bidError;
    }

    private confirm(command: PlaceBidCommand, placedBid: AuctionDTO): AuctionDTO {
        this.logger.info(BIDDING_LOG_EVENTS.BID_CONFIRMED, this.describeBid(command));
        const { auctionId, bidValue: value } = command;
        this.journal.confirmed({ auctionId, value, bidderId: placedBid.bidderId, endsAt: placedBid.endsAt.getTime() });
        return placedBid;
    }

    private async findActiveAuctions(command: PlaceBidCommand, bidError: unknown): Promise<AuctionDTO[]> {
        try {
            return await this.auctionGateway.getActiveAuctions();
        } catch {
            this.logger.error(BIDDING_LOG_EVENTS.BID_UNCONFIRMED, this.describeBid(command), bidError);
            throw bidError;
        }
    }

    private isOurBid(auction: AuctionDTO, account: Account, command: PlaceBidCommand): boolean {
        return (
            auction.id === command.auctionId &&
            account.isMe(auction.bidderId) &&
            auction.highestBid === command.bidValue
        );
    }

    private describeBid(command: PlaceBidCommand) {
        return { depositId: command.auctionId, bidValue: command.bidValue };
    }

    private async refund(account: Account, { auctionId, bidValue }: PlaceBidCommand): Promise<void> {
        account.refundBid(auctionId, bidValue);
        await this.accountRepository.save(account);
    }
}
