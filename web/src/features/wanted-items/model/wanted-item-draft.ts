import type { MaxMode } from "./max-mode";
import type { Currency } from "@/shared/model/currency/currency";
import type { Wear } from "@/shared/model/wear/wear";

export type WantedItemDraft = {
    maxMode: MaxMode;
    percentage: string;
    value: string;
    wear: Wear | null;
    enabled: boolean;
    currency: Currency;
};
