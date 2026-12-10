import { DomainError } from "@/packages/error/domain-error";

export class TradeRecordNotOpenedError extends DomainError {
    constructor(id: string) {
        super({
            message: `The history of trade record "${id}" doesn't start with its opening`,
            code: "TRADE_RECORD_NOT_OPENED",
        });
    }
}
