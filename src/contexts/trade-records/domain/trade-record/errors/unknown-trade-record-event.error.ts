import { DomainError } from "@/packages/error/domain-error";

export class UnknownTradeRecordEventError extends DomainError {
    constructor(name: string) {
        super({ message: `A trade record knows no event named "${name}"`, code: "UNKNOWN_TRADE_RECORD_EVENT" });
    }
}
