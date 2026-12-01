import type { CatalogItem } from "./catalog-item";
import { DEFAULT_PERCENTAGE } from "./default-percentage";
import type { WantedItemDraft } from "./wanted-item-draft";

export const createWantedItemDraft = ({ wear }: CatalogItem): WantedItemDraft => ({
    maxMode: "percentage",
    percentage: DEFAULT_PERCENTAGE,
    value: "",
    wear,
    enabled: true,
});
