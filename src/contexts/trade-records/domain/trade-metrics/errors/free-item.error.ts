import { DomainError } from "@/packages/error/domain-error";

export class FreeItemError extends DomainError {
    constructor(costCents: number) {
        super({ message: `A return needs a purchase cost above zero, not ${costCents}`, code: "FREE_ITEM" });
    }
}
