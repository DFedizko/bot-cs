import type { AccountBalanceLookup } from "../../application/look-up-account-balance/account-balance-lookup";
import type { AccountBalanceDto } from "../../application/list-accounts/list-accounts.response";
import type { AccountStoreInMemory } from "../stores/account.store.in-memory";

export class AccountBalanceLookupInMemory implements AccountBalanceLookup {
    constructor(private readonly store: AccountStoreInMemory) {}

    async findByAccountId(accountId: number): Promise<AccountBalanceDto | undefined> {
        const record = this.store.find(accountId);
        return record && { ...record.balance };
    }
}
