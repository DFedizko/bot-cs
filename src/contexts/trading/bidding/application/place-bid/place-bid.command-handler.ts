import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { Account } from "../../domain/account/account";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import { ReservationAlreadyExistsError } from "../../domain/account/errors/reservation-already-exists.error";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import type { BidsInFlight } from "../bids-in-flight";
import type { RivalBidAnswerer } from "../track-auction-update/rival-bid.answerer";
import type { AuctionJoiner } from "./auction.joiner";
import { BidOutcomeUnknownError } from "./bid-outcome-unknown.error";
import { BidPlacedEvent } from "./bid-placed.event";
import type { BidPlacer, PlacedBid } from "./bid.placer";
import { BidsBlockedError } from "./bids-blocked.error";
import { PlaceBidCommand } from "./place-bid.command";

export class PlaceBidCommandHandler implements CommandHandler<PlaceBidCommand> {
    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly placer: BidPlacer,
        private readonly joiner: AuctionJoiner,
        private readonly inFlight: BidsInFlight,
        private readonly rivalBids: RivalBidAnswerer,
        private readonly eventBus: EventBus,
        private readonly changes: AccountChanges,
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
        if (account.hasReservationFor(command.auctionId)) throw new ReservationAlreadyExistsError(command.auctionId);
        try {
            await this.placeAndJoin(account, command);
        } catch (error: unknown) {
            await this.answerUnlessBlocked(account, command, error);
            throw error;
        }
    }

    private async placeAndJoin(account: Account, command: PlaceBidCommand): Promise<void> {
        const placed = await this.placer.place(account, command);
        if (placed) await this.takePart(placed);
        const rival = this.inFlight.land(command.auctionId);
        if (placed && rival && rival.value > placed.bid.bidValue) await this.rivalBids.answer(rival, account);
    }

    private async takePart(placed: PlacedBid): Promise<void> {
        await this.joiner.joinOrFollow(placed.bid, placed.auction.endsAt.getTime());
        const { auctionId, accountId, bidValue } = placed.bid;
        const { bidderId } = placed.auction;
        await this.eventBus.publish([new BidPlacedEvent({ auctionId, accountId, bidValue, bidderId })]);
    }

    private async answerUnlessBlocked(account: Account, command: PlaceBidCommand, error: unknown): Promise<void> {
        const rival = this.inFlight.land(command.auctionId);
        if (!rival || error instanceof BidsBlockedError) return;
        if (error instanceof BidOutcomeUnknownError) await this.joiner.joinOrFollow(command, rival.endsAt);
        await this.rivalBids.answer(rival, account);
    }
}
