import { useCallback, useState } from "react";
import type { CatalogPage } from "../../model/catalog-page";
import { FIRST_CATALOG_PAGE } from "../../model/first-catalog-page";
import type { CatalogService } from "../ports/catalog.service";
import { useCatalogSearchQuery } from "../queries/useCatalogSearchQuery";

const NO_PAGES: ReadonlyArray<CatalogPage> = [];
const NO_MATCHES = 0;

export function useCatalogPages(service: CatalogService, searched: string | null) {
    const [start, setStart] = useState({ searched, page: FIRST_CATALOG_PAGE });
    const startPage = start.searched === searched ? start.page : FIRST_CATALOG_PAGE;
    const jumpTo = useCallback(
        (page: number) =>
            setStart((current) =>
                current.searched === searched && current.page === page ? current : { searched, page },
            ),
        [searched],
    );
    const search = useCatalogSearchQuery(service, searched, startPage);
    const pages = search.data?.pages ?? NO_PAGES;
    return {
        search,
        pages,
        total: search.data ? (pages.at(0)?.total ?? NO_MATCHES) : undefined,
        jumpTo,
    };
}
