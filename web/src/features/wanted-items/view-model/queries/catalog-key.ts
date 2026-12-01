import type { CatalogStart } from "../../model/catalog-start";

export const catalogKey = (query: string | null, { page, jump }: CatalogStart) =>
    ["catalog", query, page, jump] as const;
