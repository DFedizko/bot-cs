import { DomainError } from "@/packages/error/domain-error";

export class InvalidTradeTrackingTokenError extends DomainError {
    constructor() {
        super({
            message: "The Steam access token for trade tracking is empty",
            code: "INVALID_TRADE_TRACKING_TOKEN",
        });
    }
}
