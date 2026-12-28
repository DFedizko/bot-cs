import { useInfiniteStart } from "@/shared/hooks/useInfiniteStart";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { useVirtualizedInfiniteScroll } from "@/shared/hooks/useVirtualizedInfiniteScroll";
import { CATALOG_OVERSCAN } from "../../model/catalog-overscan";
import { CATALOG_PHONE_ROW_HEIGHT } from "../../model/catalog-phone-row-height";
import { CATALOG_ROW_HEIGHT } from "../../model/catalog-row-height";
import type { CatalogPage } from "../../model/catalog-page";
import type { CatalogService } from "../ports/catalog.service";
import { useCatalogSearchQuery } from "../queries/useCatalogSearchQuery";

const NO_PAGES: ReadonlyArray<CatalogPage> = [];

export function useCatalogResults(service: CatalogService, searched: string | null) {
    const { start, jumpTo } = useInfiniteStart(searched);
    const search = useCatalogSearchQuery(service, searched, start);
    const scroll = useVirtualizedInfiniteScroll({
        pages: search,
        resetKey: searched,
        jumpTo,
        rowHeight: useIsMobile() ? CATALOG_PHONE_ROW_HEIGHT : CATALOG_ROW_HEIGHT,
        overscan: CATALOG_OVERSCAN,
    });
    return { failed: search.isError, pages: search.data?.pages ?? NO_PAGES, ...scroll };
}
