import { DomainError } from "@/packages/error/domain-error";

export class NegativeCentsError extends DomainError {
    constructor(field: string, cents: number) {
        super({ message: `The ${field} of a trade can't be ${cents} coin cents`, code: "NEGATIVE_CENTS" });
    }
}
