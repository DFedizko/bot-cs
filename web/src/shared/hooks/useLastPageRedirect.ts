import { useEffect } from "react";

type PagedSearch = { page: number };
type ReplaceOption = { replace?: boolean };

const REPLACE_ENTRY: ReplaceOption = { replace: true };

export function useLastPageRedirect<TSearch extends PagedSearch>(
    search: TSearch,
    pageCount: number | null,
    onSearchChange: (search: TSearch, options?: ReplaceOption) => void,
) {
    const isPastEnd = pageCount !== null && search.page > pageCount;
    useEffect(() => {
        if (isPastEnd) onSearchChange({ ...search, page: pageCount }, REPLACE_ENTRY);
    }, [isPastEnd, pageCount, search, onSearchChange]);
}
