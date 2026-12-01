import { formatMoney } from "@/shared/model/currency/format-money";
import type { Account } from "./account";
import type { AccountSummary } from "./account-summary";

export const summarizeAccount = ({ id, name, balance, currency }: Account): AccountSummary => ({
    id,
    name,
    initial: name.charAt(0).toUpperCase(),
    balance: formatMoney(balance, currency),
});
