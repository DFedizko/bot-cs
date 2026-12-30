import { Fact } from "@/packages/building-blocks/fact";
import { TradeRecordLockEndReportedEvent } from "./events/trade-record-lock-end-reported.event";
import { TradeRecordReceivedEvent, type Receipt } from "./events/trade-record-received.event";
import { TradeRecordUnlockedEvent } from "./events/trade-record-unlocked.event";
import type { TradeRecordId } from "./trade-record-id";
import type { TradeRecordState } from "./trade-record-state";
import { TradeRecordStatus } from "./trade-record-status";

export class TradeLock {
    static readonly ENDED_BY_LISTING = "unlocked";

    static isHolding({ status }: TradeRecordState): boolean {
        return status === TradeRecordStatus.TRADE_LOCKED;
    }

    static endingAt(listing: Fact, { tradeLockEndsAt }: TradeRecordState): Fact {
        const listedAt = listing.getAt().getValue();
        const at = Math.min(tradeLockEndsAt ?? listedAt, listedAt);
        return Fact.of({ key: listing.derive(TradeLock.ENDED_BY_LISTING).getKey(), at });
    }

    static start(id: TradeRecordId, fact: Fact, receipt: Receipt): TradeRecordReceivedEvent {
        return new TradeRecordReceivedEvent(id, { factKey: fact.getKey(), ...receipt }, fact.getAt().getValue());
    }

    static reportEnd(id: TradeRecordId, fact: Fact, tradeLockEndsAt: number): TradeRecordLockEndReportedEvent {
        const reported = { factKey: fact.getKey(), tradeLockEndsAt };
        return new TradeRecordLockEndReportedEvent(id, reported, fact.getAt().getValue());
    }

    static end(id: TradeRecordId, fact: Fact): TradeRecordUnlockedEvent {
        return new TradeRecordUnlockedEvent(id, { factKey: fact.getKey() }, fact.getAt().getValue());
    }
}
