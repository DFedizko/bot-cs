import type { MaxMode } from "./max-mode";
import type { Currency } from "@/shared/model/currency/currency";

export type WantedItemDraft = {
    maxMode: MaxMode;
    percentage: string;
    value: number;
    enabled: boolean;
    currency: Currency;
};
