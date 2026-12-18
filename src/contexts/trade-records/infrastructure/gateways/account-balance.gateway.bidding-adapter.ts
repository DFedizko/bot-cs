import type { AccountBalanceLookup } from "@/contexts/trading/bidding";
import type { AccountBalanceGateway } from "../../application/forecast-capital/account-balance.gateway";
import { AccountBalanceUnknownError } from "../../application/forecast-capital/account-balance-unknown.error";

export class AccountBalanceGatewayBiddingAdapter implements AccountBalanceGateway {
    constructor(private readonly lookup: AccountBalanceLookup) {}

    async freeBalanceOf(accountId: number): Promise<number> {
        const balance = await this.lookup.findByAccountId(accountId);
        if (!balance) throw new AccountBalanceUnknownError(accountId);
        return balance.available;
    }
}
