import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import type { AuctionJournal } from "../auction-journal";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import { EndParticipationsCommand } from "./end-participations.command";

const NEXT_BID_ABOVE_MAX = "next_bid_above_max";

type PassedMax = { nextBid: number; maxBid: number; rivalBid?: number };

export class AuctionLeaver {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly journal: AuctionJournal,
        private readonly logger: Logger,
    ) {}

    async leave(auctionId: number, bids: PassedMax): Promise<void> {
        const reason = NEXT_BID_ABOVE_MAX;
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_LEFT, { depositId: auctionId, reason, ...bids });
        this.journal.left(auctionId, reason);
        await this.commandBus.dispatch(new EndParticipationsCommand([auctionId], ParticipationEnding.LEFT));
    }
}
