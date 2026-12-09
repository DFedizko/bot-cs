import { DomainError } from "@/packages/error/domain-error";

export class NegativeDurationError extends DomainError {
    constructor(milliseconds: number) {
        super({ message: `A trade phase can't last ${milliseconds} ms`, code: "NEGATIVE_DURATION" });
    }
}
