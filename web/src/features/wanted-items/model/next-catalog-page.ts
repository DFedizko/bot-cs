import type { CatalogPage } from "./catalog-page";

const NEXT = 1;

export const nextCatalogPage = ({ page, pageSize, total }: CatalogPage): number | undefined =>
    page * pageSize < total ? page + NEXT : undefined;
