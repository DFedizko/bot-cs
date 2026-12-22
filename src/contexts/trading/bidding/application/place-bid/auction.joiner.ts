import type { Clock } from "@/packages/application/clock";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import type { AuctionDTO } from "./auction.gateway";
import type { Bid, BidLog } from "./bid.log";
import type { PlacedBid } from "./bid.placer";

export class AuctionJoiner {
    constructor(
        private readonly participations: AuctionParticipationRepository,
        private readonly clock: Clock,
        private readonly log: BidLog,
    ) {}

    async joinOrFollow({ bid, auction }: PlacedBid): Promise<void> {
        try {
            await this.participate(bid, this.liveEndOf(auction));
        } catch (error: unknown) {
            this.log.participationUnsaved(bid, error);
        }
    }

    private liveEndOf(auction: AuctionDTO): number {
        const now = this.clock.now();
        const endsAt = auction.endsAt.getTime();
        return endsAt > now ? endsAt : now;
    }

    private async participate(bid: Bid, endsAt: number): Promise<void> {
        const known = await this.participations.findByAuctionId(new AuctionId(bid.auctionId));
        if (known) return this.extend(known, endsAt);
        if (bid.maxBid !== undefined) await this.join(bid, bid.maxBid, endsAt);
    }

    private async extend(participation: AuctionParticipation, endsAt: number): Promise<void> {
        if (participation.extendTo(endsAt)) await this.participations.save(participation);
    }

    private async join(bid: Bid, maxBid: number, endsAt: number): Promise<void> {
        const { auctionId, accountId } = bid;
        await this.participations.save(AuctionParticipation.create({ auctionId, accountId, maxBid, endsAt }));
        this.log.joined(bid, maxBid);
    }
}
