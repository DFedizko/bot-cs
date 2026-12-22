import type { EventListener } from "@/packages/application/event-listener";
import { OutbidEvent } from "../track-auction-update/outbid.event";
import type { Logger } from "@/packages/application/logger";
import type { CommandBus } from "@/packages/application/command-bus";
import { BidIncrementer } from "../../domain/bid-incrementer";
import { PlaceBidCommand } from "./place-bid.command";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import { EndParticipationsCommand } from "../end-auction-participation/end-participations.command";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import type { AuctionJournal } from "../auction-journal";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";

const NEXT_BID_ABOVE_MAX = "next_bid_above_max";

export class OnOutbidCounterBid implements EventListener {
    constructor(
        private readonly auctionParticipationRepo: AuctionParticipationRepository,
        private readonly logger: Logger,
        private readonly commandBus: CommandBus,
        private readonly journal: AuctionJournal,
    ) {}

    subscribedTo(): string {
        return OutbidEvent.EVENT_NAME;
    }

    async on(event: OutbidEvent): Promise<void> {
        const { auctionId, accountId, value } = event.payload;
        const auctionParticipation = await this.auctionParticipationRepo.findByAuctionId(new AuctionId(auctionId));
        if (!auctionParticipation)
            return this.logger.warn(BIDDING_LOG_EVENTS.AUCTION_UNTRACKED, { depositId: auctionId });
        const nextBid = BidIncrementer.nextFor(value);
        const bids = { depositId: auctionId, rivalBid: value, nextBid, maxBid: auctionParticipation.getMaxBid() };
        if (nextBid > auctionParticipation.getMaxBid()) return this.leave(auctionId, bids);
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_COUNTER_BID, bids);
        await this.commandBus.dispatch(new PlaceBidCommand({ auctionId, accountId, bidValue: nextBid }));
    }

    private async leave(auctionId: number, bids: Record<string, number>): Promise<void> {
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_LEFT, {
            depositId: auctionId,
            reason: NEXT_BID_ABOVE_MAX,
            ...bids,
        });
        this.journal.left(auctionId, NEXT_BID_ABOVE_MAX);
        await this.commandBus.dispatch(new EndParticipationsCommand([auctionId], ParticipationEnding.LEFT));
    }
}
