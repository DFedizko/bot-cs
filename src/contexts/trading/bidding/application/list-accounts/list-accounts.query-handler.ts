import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { UserCurrencyConverter } from "../user-currency.converter";
import { ListAccountsQuery } from "./list-accounts.query";
import type { AccountDto, ListAccountsResponse } from "./list-accounts.response";
import type { AccountsDao } from "./accounts.dao";

export class ListAccountsQueryHandler implements QueryHandler<ListAccountsQuery, ListAccountsResponse> {
    constructor(
        private readonly dao: AccountsDao,
        private readonly converter: UserCurrencyConverter,
    ) {}

    subscribedTo(): string {
        return ListAccountsQuery.QUERY_NAME;
    }

    async handle({ currency }: ListAccountsQuery): Promise<ListAccountsResponse> {
        const accounts = await this.dao.list();
        return currency ? this.showIn(accounts, currency) : accounts;
    }

    private showIn({ items }: ListAccountsResponse, currency: UserCurrency): ListAccountsResponse {
        return { items: items.map((account) => this.showAccountIn(account, currency)), currency };
    }

    private showAccountIn(account: AccountDto, currency: UserCurrency): AccountDto {
        const show = (coinCents: number) => this.converter.fromCoinCents(coinCents, currency);
        const { total, reserved, available } = account.balance;
        return { ...account, balance: { total: show(total), reserved: show(reserved), available: show(available) } };
    }
}
