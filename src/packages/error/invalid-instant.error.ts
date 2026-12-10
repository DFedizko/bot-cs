import { DomainError } from "./domain-error";

export class InvalidInstantError extends DomainError {
    constructor(milliseconds: number) {
        super({
            message: `A moment must be a whole number of milliseconds since the epoch, not "${milliseconds}"`,
            code: "INVALID_INSTANT",
        });
    }
}
