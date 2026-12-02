import { DomainError } from "@/packages/error/domain-error";

export class InvalidSaleDeadlineError extends DomainError {
    constructor(deadline: string) {
        super({ message: `The sale deadline "${deadline}" is not a date`, code: "INVALID_SALE_DEADLINE" });
    }
}
