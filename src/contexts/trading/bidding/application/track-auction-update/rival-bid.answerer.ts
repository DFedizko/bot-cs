import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { Account } from "../../domain/account/account";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import type { BidsInFlight } from "../bids-in-flight";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import { OutbidEvent } from "./outbid.event";

export type RivalBid = { auctionId: number; accountId: number; bidderId: number; value: number; endsAt: number };

export class RivalBidAnswerer {
    constructor(
        private readonly accountRepository: AccountRepository,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
        private readonly changes: AccountChanges,
        private readonly inFlight: BidsInFlight,
    ) {}

    async answer(rival: RivalBid, account: Account): Promise<void> {
        if (this.inFlight.hold(rival)) return;
        if (account.hasReservedAbove(rival.auctionId, rival.value)) return;
        await this.changes.during(() => this.loseTo(rival, account));
    }

    private async loseTo({ bidderId, ...outbid }: RivalBid, account: Account): Promise<void> {
        const { auctionId, value } = outbid;
        await this.release(account, auctionId);
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_OUTBID, { depositId: auctionId, rivalBid: value, bidderId });
        await this.eventBus.publish([new OutbidEvent(outbid)]);
    }

    private async release(account: Account, auctionId: number): Promise<void> {
        if (!account.hasReservationFor(auctionId)) return;
        account.refundFor(auctionId);
        await this.accountRepository.save(account);
    }
}
