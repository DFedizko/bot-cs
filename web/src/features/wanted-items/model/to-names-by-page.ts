import type { CatalogPage } from "./catalog-page";

export const toNamesByPage = (pages: ReadonlyArray<CatalogPage>): Array<Array<string>> =>
    pages.map(({ items }) => items.map(({ marketHashName }) => marketHashName));
