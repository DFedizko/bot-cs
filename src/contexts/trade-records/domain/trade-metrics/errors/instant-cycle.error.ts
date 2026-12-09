import { DomainError } from "@/packages/error/domain-error";

export class InstantCycleError extends DomainError {
    constructor() {
        super({ message: "A cycle that took no time has no daily return", code: "INSTANT_CYCLE" });
    }
}
