import { BaseError } from "@/packages/building-blocks/base-error";

export class UnknownAccountError extends BaseError {
    constructor(accountId: number) {
        super({ message: `The bot doesn't sell for the account ${accountId}`, code: "UNKNOWN_ACCOUNT" });
    }
}
