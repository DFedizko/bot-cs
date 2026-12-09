import { BaseError } from "@/packages/building-blocks/base-error";

export class TradeRecordConflictError extends BaseError {
    constructor(id: string) {
        super({
            message: `Trade record "${id}" changed while this fact was being recorded`,
            code: "TRADE_RECORD_CONFLICT",
        });
    }
}
