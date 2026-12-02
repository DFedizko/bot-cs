import { DomainError } from "@/packages/error/domain-error";

export class UnsupportedSaleItemError extends DomainError {
    constructor(appId: number) {
        super({ message: `Only CS2 items can be sold, not app "${appId}"`, code: "UNSUPPORTED_SALE_ITEM" });
    }
}
