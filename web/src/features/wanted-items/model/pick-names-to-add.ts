import type { Wear } from "@/shared/model/wear/wear";
import type { CatalogItem } from "./catalog-item";

export const pickNamesToAdd = (
    item: CatalogItem,
    offered: ReadonlyArray<CatalogItem>,
    picked: ReadonlyArray<Wear>,
): Array<string> => {
    if (offered.length === 0) return [item.marketHashName];
    const wears: ReadonlyArray<Wear | null> = picked.length > 0 ? picked : [item.wear];
    return offered.filter(({ wear }) => wears.includes(wear)).map(({ marketHashName }) => marketHashName);
};
