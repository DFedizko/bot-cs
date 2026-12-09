import { DomainError } from "@/packages/error/domain-error";

export class EmptyFactKeyError extends DomainError {
    constructor() {
        super({ message: "A fact needs a key that tells it apart from every other fact", code: "EMPTY_FACT_KEY" });
    }
}
