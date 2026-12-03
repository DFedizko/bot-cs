import type { Wear } from "@/shared/model/wear/wear";
import type { CatalogItem } from "./catalog-item";

export const toOwnWears = ({ wear }: CatalogItem): Array<Wear> => (wear ? [wear] : []);
