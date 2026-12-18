import { countPages } from "./count-pages";
import type { PaginationState } from "./pagination-state";

type PageAsked = { page: number; pageSize: number };

const FIRST_ITEM = 1;

export function toPaginationState(
    total: number,
    { page, pageSize }: PageAsked,
    pageSizes: ReadonlyArray<number>,
): PaginationState {
    return {
        page,
        pageCount: countPages(total, pageSize),
        pageSize,
        pageSizes,
        from: total === 0 ? 0 : (page - FIRST_ITEM) * pageSize + FIRST_ITEM,
        to: Math.min(total, page * pageSize),
        total,
    };
}
