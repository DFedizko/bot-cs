import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";
import type { CatalogItem } from "./catalog-item";

export type CatalogPage = InfinitePage<CatalogItem>;
