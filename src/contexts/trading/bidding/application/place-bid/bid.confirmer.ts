import type { Account } from "../../domain/account/account";
import type { AuctionJournal } from "../auction-journal";
import type { AuctionDTO, AuctionGateway } from "./auction.gateway";
import type { Bid, BidLog } from "./bid.log";

export class BidConfirmer {
    constructor(
        private readonly auctionGateway: AuctionGateway,
        private readonly journal: AuctionJournal,
        private readonly log: BidLog,
    ) {}

    async confirm(account: Account, bid: Bid, bidError: unknown): Promise<AuctionDTO | undefined> {
        const auctions = await this.findActiveAuctions(bid, bidError);
        const placedBid = auctions.find((auction) => this.isOurBid(auction, account, bid));
        if (placedBid) this.noteConfirmed(bid, placedBid);
        else this.log.notPlaced(bid, bidError);
        return placedBid;
    }

    private async findActiveAuctions(bid: Bid, bidError: unknown): Promise<AuctionDTO[]> {
        try {
            return await this.auctionGateway.getActiveAuctions();
        } catch {
            this.log.unconfirmed(bid, bidError);
            throw bidError;
        }
    }

    private isOurBid(auction: AuctionDTO, account: Account, bid: Bid): boolean {
        return auction.id === bid.auctionId && account.isMe(auction.bidderId) && auction.highestBid === bid.bidValue;
    }

    private noteConfirmed(bid: Bid, { bidderId, endsAt }: AuctionDTO): void {
        this.log.confirmed(bid);
        const { auctionId, bidValue: value } = bid;
        this.journal.confirmed({ auctionId, value, bidderId, endsAt: endsAt.getTime() });
    }
}
