import { BaseError } from "@/packages/building-blocks/base-error";

export class TradeRecordNotFoundError extends BaseError {
    constructor(key: string) {
        super({ message: `No trade record has ${key} yet`, code: "TRADE_RECORD_NOT_FOUND" });
    }
}
