import type { CatalogPage } from "./catalog-page";
import { FIRST_CATALOG_PAGE } from "./first-catalog-page";

const PREVIOUS = 1;

export const previousCatalogPage = ({ page }: CatalogPage): number | undefined =>
    page > FIRST_CATALOG_PAGE ? page - PREVIOUS : undefined;
