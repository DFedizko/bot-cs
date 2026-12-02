import { BaseError } from "@/packages/building-blocks/base-error";

export class CsgUnavailableError extends BaseError {
    constructor(action: string, reason: string) {
        super({
            message: `CSGOEmpire couldn't ${action} right now, try again later: ${reason}`,
            code: "CSG_UNAVAILABLE",
        });
    }
}
