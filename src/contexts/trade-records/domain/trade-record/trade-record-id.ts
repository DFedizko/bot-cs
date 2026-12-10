import { UUID } from "@/packages/domain-primitives/uuid";

export class TradeRecordId extends UUID {
    static override create(): TradeRecordId {
        return new TradeRecordId(UUID.create().getValue());
    }

    static override restore(value: string): TradeRecordId {
        return new TradeRecordId(UUID.restore(value).getValue());
    }
}
