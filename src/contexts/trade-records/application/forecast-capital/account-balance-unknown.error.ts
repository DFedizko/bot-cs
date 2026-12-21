import { BaseError } from "@/packages/building-blocks/base-error";

export class AccountBalanceUnknownError extends BaseError {
    constructor(accountId: number) {
        super({
            message: `The balance of the account ${accountId} is not known yet`,
            code: "ACCOUNT_BALANCE_UNKNOWN",
        });
    }
}
