import { TradeLockEndedEvent } from "@/contexts/shared-kernel/events/trade-lock-ended.event";
import type { EventBus } from "@/packages/application/event-bus";
import { InspectedItem } from "../../domain/trade-record/inspected-item";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";

export class TradeLockEndAnnouncer {
    constructor(private readonly eventBus: EventBus) {}

    async announce(previous: TradeRecordStatus, record: TradeRecord): Promise<void> {
        const { accountId, purchaseId, steamOfferId, status, ...item } = record.toPrimitives();
        if (previous !== TradeRecordStatus.TRADE_LOCKED || status === previous) return;
        if (purchaseId === null || steamOfferId === null || InspectedItem.isKnown(item)) return;
        await this.eventBus.publish([new TradeLockEndedEvent({ accountId, purchaseId, steamOfferId })]);
    }
}
