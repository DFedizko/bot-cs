import type { Wear } from "@/shared/model/wear/wear";
import type { CatalogItem } from "./catalog-item";

export const pickNamesToAdd = (
    item: CatalogItem,
    wears: ReadonlyArray<CatalogItem>,
    picked: ReadonlyArray<Wear>,
): Array<string> => {
    const names = wears.filter(({ wear }) => wear !== null && picked.includes(wear)).map((wear) => wear.marketHashName);
    return names.length > 0 ? names : [item.marketHashName];
};
