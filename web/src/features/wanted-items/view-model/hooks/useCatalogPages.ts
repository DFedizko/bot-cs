import { useCallback, useState } from "react";
import type { CatalogPage } from "../../model/catalog-page";
import type { CatalogStart } from "../../model/catalog-start";
import { FIRST_CATALOG_PAGE } from "../../model/first-catalog-page";
import type { CatalogService } from "../ports/catalog.service";
import { useCatalogSearchQuery } from "../queries/useCatalogSearchQuery";

const NO_PAGES: ReadonlyArray<CatalogPage> = [];
const NO_MATCHES = 0;
const NO_JUMP = 0;
const NEXT_JUMP = 1;
const FIRST_START: CatalogStart = { page: FIRST_CATALOG_PAGE, jump: NO_JUMP };

export function useCatalogPages(service: CatalogService, searched: string | null) {
    const [jumped, setJumped] = useState({ searched, start: FIRST_START });
    const start = jumped.searched === searched ? jumped.start : FIRST_START;
    const jumpTo = useCallback(
        (page: number) => setJumped((current) => ({ searched, start: { page, jump: current.start.jump + NEXT_JUMP } })),
        [searched],
    );
    const search = useCatalogSearchQuery(service, searched, start);
    const pages = search.data?.pages ?? NO_PAGES;
    return {
        search,
        pages,
        total: search.data ? (pages.at(0)?.total ?? NO_MATCHES) : undefined,
        jumpTo,
    };
}
