import { FIRST_CATALOG_PAGE } from "./first-catalog-page";

export const catalogPageOf = (index: number, pageSize: number): number =>
    Math.floor(index / pageSize) + FIRST_CATALOG_PAGE;
