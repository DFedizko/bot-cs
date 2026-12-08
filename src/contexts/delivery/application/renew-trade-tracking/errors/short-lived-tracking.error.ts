import { BaseError } from "@/packages/building-blocks/base-error";

export class ShortLivedTrackingError extends BaseError {
    constructor() {
        super({
            message: "CSGOEmpire still shows the trade tracking token expiring soon after the update",
            code: "SHORT_LIVED_TRACKING",
        });
    }
}
