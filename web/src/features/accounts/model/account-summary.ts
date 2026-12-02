import type { FormattedMoney } from "@/shared/model/currency/formatted-money";

export type AccountSummary = {
    id: string;
    name: string;
    initial: string;
    balance: FormattedMoney;
};
