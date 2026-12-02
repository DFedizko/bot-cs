import { definePort } from "@/shared/lib/define-port";
import type { Currency } from "@/shared/model/currency/currency";
import type { Account } from "../../model/account";

const ACCOUNTS_SERVICE_PORT = "AccountsService";

export interface AccountsService {
    list: (currency: Currency) => Promise<Array<Account>>;
}

export const { Provider: AccountsServiceProvider, usePort: useAccountsService } =
    definePort<AccountsService>(ACCOUNTS_SERVICE_PORT);
