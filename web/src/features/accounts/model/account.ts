import type { Currency } from "@/shared/model/currency/currency";

export type Account = {
    id: string;
    name: string;
    balance: number;
    currency: Currency;
};
