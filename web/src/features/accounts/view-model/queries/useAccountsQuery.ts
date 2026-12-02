import { useQuery } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { AccountsService } from "../ports/accounts.service";

const ACCOUNTS_KEY = "accounts";

export function useAccountsQuery(service: AccountsService, currency: Currency) {
    return useQuery({ queryKey: [ACCOUNTS_KEY, currency], queryFn: () => service.list(currency) });
}
