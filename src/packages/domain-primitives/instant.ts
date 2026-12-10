import { ValueObject } from "../building-blocks/value-object";
import { InvalidInstantError } from "../error/invalid-instant.error";

export class Instant extends ValueObject<number> {
    private static readonly EPOCH = 0;

    constructor(milliseconds: number) {
        if (!Number.isSafeInteger(milliseconds) || milliseconds < Instant.EPOCH)
            throw new InvalidInstantError(milliseconds);
        super(milliseconds);
    }
}
