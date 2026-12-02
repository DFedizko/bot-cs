import type { Currency } from "@/shared/model/currency/currency";
import type { CatalogItem } from "./catalog-item";
import { DEFAULT_PERCENTAGE } from "./default-percentage";
import { NO_AMOUNT } from "./no-amount";
import type { WantedItemDraft } from "./wanted-item-draft";

export const createWantedItemDraft = ({ wear }: CatalogItem, currency: Currency): WantedItemDraft => ({
    maxMode: "percentage",
    percentage: DEFAULT_PERCENTAGE,
    value: NO_AMOUNT,
    wear,
    enabled: true,
    currency,
});
