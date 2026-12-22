import type { EventListener } from "@/packages/application/event-listener";
import { OutbidEvent } from "../track-auction-update/outbid.event";
import type { Logger } from "@/packages/application/logger";
import type { CommandBus } from "@/packages/application/command-bus";
import { BidIncrementer } from "../../domain/bid-incrementer";
import { PlaceBidCommand } from "./place-bid.command";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import type { AuctionLeaver } from "../end-auction-participation/auction.leaver";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";

export class OnOutbidCounterBid implements EventListener {
    constructor(
        private readonly auctionParticipationRepo: AuctionParticipationRepository,
        private readonly logger: Logger,
        private readonly commandBus: CommandBus,
        private readonly leaver: AuctionLeaver,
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
        const maxBid = auctionParticipation.getMaxBid();
        const bids = { rivalBid: value, nextBid, maxBid };
        if (nextBid > maxBid) return this.leaver.leave(auctionId, bids);
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_COUNTER_BID, { depositId: auctionId, ...bids });
        await this.commandBus.dispatch(new PlaceBidCommand({ auctionId, accountId, bidValue: nextBid }));
    }
}
