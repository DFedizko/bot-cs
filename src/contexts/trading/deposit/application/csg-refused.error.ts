import { BaseError } from "@/packages/building-blocks/base-error";

export class CsgRefusedError extends BaseError {
    constructor(action: string, reason: string) {
        super({ message: `CSGOEmpire refused to ${action}: ${reason}`, code: "CSG_REFUSED" });
    }
}
