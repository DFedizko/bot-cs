import { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import type { AuctionParticipationRow } from "../daos/auction-participation.row";

export class AuctionParticipationMapper {
    static toRow(participation: AuctionParticipation, updatedAt: number): AuctionParticipationRow {
        const { maxBid, ...props } = participation.toPrimitives();
        return { ...props, maxBidCents: maxBid, updatedAt };
    }

    static toAggregate({ auctionId, accountId, maxBidCents, endsAt }: AuctionParticipationRow): AuctionParticipation {
        return AuctionParticipation.fromPrimitives({ auctionId, accountId, maxBid: maxBidCents, endsAt });
    }
}
