import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import type { Fact } from "@/packages/building-blocks/fact";
import { TradeRecordItemInspectedEvent } from "./events/trade-record-item-inspected.event";
import type { TradeRecordId } from "./trade-record-id";

export class InspectedItem {
    static isKnown({ patternNumber, fullFloat }: ItemInspection): boolean {
        return patternNumber !== null || fullFloat !== null;
    }

    static record(id: TradeRecordId, fact: Fact, inspection: ItemInspection): TradeRecordItemInspectedEvent {
        const inspected = { factKey: fact.getKey(), ...inspection };
        return new TradeRecordItemInspectedEvent(id, inspected, fact.getAt().getValue());
    }
}
