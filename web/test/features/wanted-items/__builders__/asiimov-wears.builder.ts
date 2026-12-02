import type { CatalogItem } from "@/features/wanted-items/model/catalog-item";
import type { Wear } from "@/shared/model/wear/wear";
import { catalogItemBuilder } from "./catalog-item.builder";

export const asiimovIn = (wear: Wear): CatalogItem =>
    catalogItemBuilder({ marketHashName: `AWP | Asiimov (${wear})`, wear });

export const asiimovWearsBuilder = (...wears: Array<Wear>): Array<CatalogItem> => wears.map(asiimovIn);
