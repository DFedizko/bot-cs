import type { AccountBalanceDto } from "../list-accounts/list-accounts.response";

export interface AccountBalanceLookup {
    findByAccountId(accountId: number): Promise<AccountBalanceDto | undefined>;
}
