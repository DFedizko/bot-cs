import { BaseError } from "@/packages/building-blocks/base-error";

export class InvalidWantedItemRowError extends BaseError {
    static readonly CODE = "INVALID_WANTED_ITEM_ROW";

    constructor(name: string) {
        super({
            message: `The stored wanted item "${name}" has no max for its type`,
            code: InvalidWantedItemRowError.CODE,
        });
    }
}
