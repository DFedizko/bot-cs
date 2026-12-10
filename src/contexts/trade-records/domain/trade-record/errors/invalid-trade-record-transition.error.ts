import { DomainError } from "@/packages/error/domain-error";
import type { TradeRecordStatus } from "../trade-record-status";

export class InvalidTradeRecordTransitionError extends DomainError {
    constructor(from: TradeRecordStatus, to: TradeRecordStatus, factKey: string) {
        super({
            message: `A trade record can't go from "${from}" to "${to}" (fact "${factKey}")`,
            code: "INVALID_TRADE_RECORD_TRANSITION",
        });
    }
}
