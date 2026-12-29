import type { Clock } from "@/packages/application/clock";
import type { AuctionJournal } from "../auction-journal";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { PlaceBidCommand } from "./place-bid.command";
import type { AuctionDTO, AuctionGateway } from "./auction.gateway";
import type { EventBus } from "@/packages/application/event-bus";
import { BidPlacedEvent } from "./bid-placed.event";
import { BidAlreadyPlacedError } from "./bid-already-placed.error";
import { BidRejectedError } from "./bid-rejected.error";
import { BidPostponedError } from "./bid-postponed.error";
import { type BidRetries, PostponeReason } from "./bid-retries";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { Account } from "../../domain/account/account";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import type { Logger } from "@/packages/application/logger";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import type { HeldParticipations } from "../held-participations";
import { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import { EndParticipationsCommand } from "../end-auction-participation/end-participations.command";
import type { CommandBus } from "@/packages/application/command-bus";
import { BidIncrementer } from "../../domain/bid-incrementer";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";

export class PlaceBidCommandHandler implements CommandHandler<PlaceBidCommand> {
    static readonly MAX_ATTEMPTS = 3;
    private static readonly NEXT_BID_ABOVE_MAX = "next_bid_above_max";
    private currentLook?: Promise<AuctionDTO[]>;

    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly participations: AuctionParticipationRepository & HeldParticipations,
        private readonly logger: Logger,
        private readonly auctionGateway: AuctionGateway,
        private readonly eventBus: EventBus,
        private readonly journal: AuctionJournal,
        private readonly clock: Clock,
        private readonly changes: AccountChanges,
        private readonly commandBus: Pick<CommandBus, "dispatch">,
        private readonly retries: BidRetries,
    ) {}

    subscribedTo(): string {
        return PlaceBidCommand.COMMAND_NAME;
    }

    async handle(command: PlaceBidCommand): Promise<void> {
        await this.changes.during(() => this.attempt(command));
    }

    private async attempt(command: PlaceBidCommand): Promise<void> {
        const isFirst = command.attempt === PlaceBidCommand.FIRST_ATTEMPT;
        try {
            await (isFirst ? this.bid(command) : this.tryAgain(command));
        } finally {
            await this.releaseUnplaced(command.auctionId);
        }
    }

    private async releaseUnplaced(auctionId: number): Promise<void> {
        if (!(await this.holdsAuction(auctionId))) this.participations.release(auctionId);
    }

    private async bid(command: PlaceBidCommand): Promise<void> {
        const account = await this.accountRepository.findById(new AccountId(command.accountId));
        if (!account) throw new AccountNotFoundError(command.accountId);
        if (!account.covers(command.bidValue)) return this.noteUnaffordable(account, command);
        account.reserveFor(command.auctionId, command.bidValue);
        await this.accountRepository.save(account);
        await this.expectToJoin(command);
        const bidPlaced = await this.placeBid(account, command);
        if (bidPlaced) await this.announce(command, bidPlaced);
    }

    private async announce(command: PlaceBidCommand, bidPlaced: AuctionDTO): Promise<void> {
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

    private noteUnaffordable(account: Account, command: PlaceBidCommand): void {
        const available = account.getAvailableAmount();
        this.logger.warn(BIDDING_LOG_EVENTS.BID_UNAFFORDABLE, {
            ...this.describeBid(command),
            availableBalance: available,
        });
        this.journal.unaffordable({ auctionId: command.auctionId, value: command.bidValue, available });
    }

    private async expectToJoin({ auctionId, accountId, maxBid, endsAt }: PlaceBidCommand): Promise<void> {
        if (maxBid === undefined || (await this.findParticipation(auctionId))) return;
        this.participations.hold(
            AuctionParticipation.create({ auctionId, accountId, maxBid, endsAt: this.liveEnd(endsAt) }),
        );
    }

    private findParticipation(auctionId: number): Promise<AuctionParticipation | undefined> {
        return this.participations.findByAuctionId(new AuctionId(auctionId));
    }

    private liveEnd(endsAt?: number): number {
        const now = this.clock.now();
        return endsAt && endsAt > now ? endsAt : now;
    }

    private async participate(command: PlaceBidCommand, bidPlaced: AuctionDTO): Promise<void> {
        const { auctionId, maxBid } = command;
        const endsAt = this.liveEnd(bidPlaced.endsAt.getTime());
        if (await this.holdsAuction(auctionId)) await this.expectToJoin({ ...command, endsAt });
        const participation = await this.findParticipation(auctionId);
        if (!participation) return;
        const isExtended = participation.extendTo(endsAt);
        if (isExtended || this.participations.isHeld(auctionId)) await this.save(participation, command);
        if (maxBid !== undefined)
            this.logger.info(BIDDING_LOG_EVENTS.AUCTION_JOINED, { ...this.describeBid(command), maxBid });
    }

    private async save(participation: AuctionParticipation, command: PlaceBidCommand): Promise<void> {
        try {
            await this.participations.save(participation);
        } catch (error: unknown) {
            this.logger.error(BIDDING_LOG_EVENTS.PARTICIPATION_UNSAVED, this.describeBid(command), error);
        }
    }

    private async placeBid(account: Account, command: PlaceBidCommand): Promise<AuctionDTO | void> {
        try {
            return await this.auctionGateway.placeBid(command.auctionId, command.bidValue);
        } catch (error: unknown) {
            if (!(error instanceof BidRejectedError)) return this.confirmBid(account, command, error);
            await this.refund(account, command);
            if (error instanceof BidAlreadyPlacedError) return this.bidAgainOrResign(command, error.nextBid);
            if (error instanceof BidPostponedError) return this.postpone(command, error, error.postponeReason);
            throw error;
        }
    }

    private async postpone(command: PlaceBidCommand, error: unknown, reason: PostponeReason): Promise<void> {
        const { auctionId, attempt } = command;
        if (attempt >= PlaceBidCommandHandler.MAX_ATTEMPTS) throw error;
        const participation = await this.findUnanswered(auctionId);
        if (!participation) return;
        if (this.participations.isHeld(auctionId)) await this.save(participation, command);
        this.logger.info(BIDDING_LOG_EVENTS.BID_POSTPONED, { ...this.describeBid(command), attempt, reason });
        this.retries.schedule(new PlaceBidCommand({ ...command, attempt: attempt + 1 }), reason);
    }

    private async findUnanswered(auctionId: number): Promise<AuctionParticipation | undefined> {
        const participation = await this.findParticipation(auctionId);
        if (participation?.isOverAt(this.clock.now()) || (await this.holdsAuction(auctionId))) return undefined;
        return participation;
    }

    private async tryAgain(command: PlaceBidCommand): Promise<void> {
        if (!(await this.findUnanswered(command.auctionId))) return;
        const auctions = await this.lookAgain(command);
        if (!auctions) return;
        const auction = auctions.find(({ id }) => id === command.auctionId);
        const isOutdated = auction?.bidderId === command.accountId && auction.highestBid < command.bidValue;
        if (auction && !isOutdated && (await this.isOurs(auction))) return this.claim(command, auction);
        await this.bidAgainOrResign(command, auction ? BidIncrementer.nextFor(auction.highestBid) : command.bidValue);
    }

    private async lookAgain(command: PlaceBidCommand): Promise<AuctionDTO[] | void> {
        try {
            this.currentLook ??= this.auctionGateway.getActiveAuctions();
            return await this.currentLook;
        } catch (error: unknown) {
            return this.postpone(command, error, PostponeReason.BLOCKED);
        } finally {
            this.currentLook = undefined;
        }
    }

    private async claim(command: PlaceBidCommand, auction: AuctionDTO): Promise<void> {
        const account = await this.accountRepository.findById(new AccountId(command.accountId));
        if (!account?.isMe(auction.bidderId) || !account.covers(auction.highestBid)) return;
        if (await this.holdsAuction(auction.id)) return;
        account.reserveFor(auction.id, auction.highestBid);
        await this.accountRepository.save(account);
        await this.announce(new PlaceBidCommand({ ...command, bidValue: auction.highestBid }), auction);
    }

    private async isOurs({ bidderId }: AuctionDTO): Promise<boolean> {
        const accounts = await this.accountRepository.findMany();
        return accounts.some((account) => account.isMe(bidderId));
    }

    private async bidAgainOrResign(command: PlaceBidCommand, nextBid: number): Promise<void> {
        const { auctionId } = command;
        if (await this.holdsAuction(auctionId)) return;
        const maxBid = (await this.findParticipation(auctionId))?.getMaxBid();
        if (maxBid === undefined) return;
        if (nextBid <= maxBid) return this.bid(new PlaceBidCommand({ ...command, bidValue: nextBid }));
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
