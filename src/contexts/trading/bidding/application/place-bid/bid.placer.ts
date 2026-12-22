import type { EventBus } from "@/packages/application/event-bus";
import type { Account } from "../../domain/account/account";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import { BidAttempt } from "../../domain/bid-attempt/bid-attempt";
import { RefusalVerdict } from "../../domain/bid-attempt/refusal-verdict";
import type { AccountRepository } from "../account.repository";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import type { BidsInFlight } from "../bids-in-flight";
import type { AuctionDTO, AuctionGateway } from "./auction.gateway";
import { BidRejectedError } from "./bid-rejected.error";
import type { BidConfirmer } from "./bid.confirmer";
import type { Bid, BidLog } from "./bid.log";
import { MaxBidPassedEvent } from "./max-bid-passed.event";
import { OutpacedBidError } from "./outpaced-bid.error";

export type PlacedBid = { bid: Bid; auction: AuctionDTO };

export class BidPlacer {
    constructor(
        private readonly accounts: AccountRepository,
        private readonly participations: AuctionParticipationRepository,
        private readonly auctionGateway: AuctionGateway,
        private readonly confirmer: BidConfirmer,
        private readonly inFlight: BidsInFlight,
        private readonly eventBus: EventBus,
        private readonly log: BidLog,
    ) {}

    async place(account: Account, bid: Bid): Promise<PlacedBid | undefined> {
        if (account.covers(bid.bidValue)) return this.attempt(account, bid, BidAttempt.first(bid.bidValue));
        this.log.unaffordable(bid, account);
    }

    private async attempt(account: Account, bid: Bid, attempt: BidAttempt): Promise<PlacedBid | undefined> {
        account.reserveFor(bid.auctionId, bid.bidValue);
        this.inFlight.send(bid.auctionId, bid.bidValue);
        await this.accounts.save(account);
        const answer = await this.send(account, bid);
        if (!(answer instanceof OutpacedBidError)) return { bid, auction: answer };
        return this.answerRefusal(account, bid, attempt, answer);
    }

    private async send(account: Account, bid: Bid): Promise<AuctionDTO | OutpacedBidError> {
        try {
            return await this.auctionGateway.placeBid(bid.auctionId, bid.bidValue);
        } catch (error: unknown) {
            if (error instanceof OutpacedBidError) return error;
            const placedBid = await this.confirmUnlessRejected(account, bid, error);
            if (placedBid) return placedBid;
            await this.refund(account, bid);
            throw error;
        }
    }

    private async confirmUnlessRejected(account: Account, bid: Bid, error: unknown): Promise<AuctionDTO | undefined> {
        if (error instanceof BidRejectedError) return undefined;
        return this.confirmer.confirm(account, bid, error);
    }

    private async refund(account: Account, { auctionId, bidValue }: Bid): Promise<void> {
        account.refundBid(auctionId, bidValue);
        await this.accounts.save(account);
    }

    private async answerRefusal(
        account: Account,
        bid: Bid,
        attempt: BidAttempt,
        refusal: OutpacedBidError,
    ): Promise<PlacedBid | undefined> {
        const { nextBid } = refusal;
        const maxBid = await this.findMaxBid(bid);
        await this.refund(account, bid);
        const verdict = attempt.judge({ nextBid, maxBid, availableBalance: account.getAvailableAmount() });
        this.log.outpaced(bid, refusal, verdict, maxBid);
        const nextTry = { ...bid, bidValue: nextBid };
        if (verdict === RefusalVerdict.BID_AGAIN) return this.attempt(account, nextTry, attempt.raiseTo(nextBid));
        if (verdict === RefusalVerdict.NOT_HIGHER) throw refusal;
        if (verdict === RefusalVerdict.UNAFFORDABLE) this.log.unaffordable(nextTry, account);
        if (verdict === RefusalVerdict.ABOVE_MAX && maxBid !== undefined) await this.leave(nextTry, maxBid);
    }

    private async findMaxBid({ auctionId, maxBid }: Bid): Promise<number | undefined> {
        const participation = await this.participations.findByAuctionId(new AuctionId(auctionId));
        return participation?.getMaxBid() ?? maxBid;
    }

    private async leave({ auctionId, accountId, bidValue: nextBid }: Bid, maxBid: number): Promise<void> {
        await this.eventBus.publish([new MaxBidPassedEvent({ auctionId, accountId, nextBid, maxBid })]);
    }
}
