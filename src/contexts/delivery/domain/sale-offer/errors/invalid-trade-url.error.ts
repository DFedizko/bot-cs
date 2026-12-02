import { DomainError } from "@/packages/error/domain-error";

export class InvalidTradeUrlError extends DomainError {
    constructor() {
        super({ message: "The trade url is not a Steam trade offer url", code: "INVALID_TRADE_URL" });
    }
}
