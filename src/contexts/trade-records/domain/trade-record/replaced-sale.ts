import { Fact } from "@/packages/building-blocks/fact";
import type { TradeRecordState } from "./trade-record-state";
import { TradeRecordStatus } from "./trade-record-status";

export class ReplacedSale {
    static readonly ENDED = "ended_by_new_listing";

    static isReplacedBy(listing: Fact, { status, soldAt, deliveredAt }: TradeRecordState): boolean {
        const isUndelivered = status === TradeRecordStatus.REVERSIBLE && deliveredAt === null;
        return isUndelivered && soldAt !== null && soldAt < listing.getAt().getValue();
    }

    static isEndedBy(ending: Fact, { listedAt }: TradeRecordState): boolean {
        return listedAt !== null && ending.getAt().getValue() < listedAt;
    }

    static endingAt(listing: Fact, { depositId }: TradeRecordState): Fact {
        return Fact.of({ key: `deposit:${depositId}:${ReplacedSale.ENDED}`, at: listing.getAt().getValue() });
    }
}
