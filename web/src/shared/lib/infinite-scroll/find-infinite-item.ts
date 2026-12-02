import { FIRST_INFINITE_PAGE } from "./first-infinite-page";
import type { InfinitePage } from "./infinite-page";
import { infinitePageOf } from "./infinite-page-of";

export function findInfiniteItem<TItem>(pages: ReadonlyArray<InfinitePage<TItem>>, index: number): TItem | undefined {
    const first = pages.at(0);
    if (!first) return undefined;
    const pageNumber = infinitePageOf(index, first.pageSize);
    const page = pages.find((each) => each.page === pageNumber);
    return page?.items[index - (pageNumber - FIRST_INFINITE_PAGE) * first.pageSize];
}
