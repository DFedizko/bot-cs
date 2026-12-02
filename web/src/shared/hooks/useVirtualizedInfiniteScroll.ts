import type { KeyboardEvent } from "react";
import { findInfiniteItem } from "@/shared/lib/infinite-scroll/find-infinite-item";
import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";
import { toNextActiveRow } from "@/shared/lib/infinite-scroll/to-next-active-row";
import { toRowKey } from "@/shared/lib/infinite-scroll/to-row-key";
import { toVirtualRows } from "@/shared/lib/infinite-scroll/to-virtual-rows";
import { useActiveRow } from "./useActiveRow";
import { useFailedPage } from "./useFailedPage";
import { useInfinitePageFetching } from "./useInfinitePageFetching";
import type { InfinitePagesQuery } from "./useInfinitePageFetching";
import { useVirtualRows } from "./useVirtualRows";

type VirtualizedInfiniteScroll<TItem> = {
    pages: InfinitePagesQuery<TItem>;
    resetKey: unknown;
    jumpTo: (page: number) => void;
    rowHeight: number;
    overscan: number;
};

const NO_ROWS = 0;
const COMPOSING_KEY_CODE = 229;

export function useVirtualizedInfiniteScroll<TItem>({
    pages: query,
    resetKey,
    jumpTo,
    rowHeight,
    overscan,
}: VirtualizedInfiniteScroll<TItem>) {
    const pages: ReadonlyArray<InfinitePage<TItem>> = query.data?.pages ?? [];
    const total = query.data ? (pages.at(0)?.total ?? NO_ROWS) : undefined;
    const count = total ?? NO_ROWS;
    const { activeIndex, activateRow } = useActiveRow(resetKey);
    const { listRef, scrollToIndex, slots, nearby, visible, totalSize } = useVirtualRows({
        count,
        activeIndex,
        resetKey,
        rowHeight,
        overscan,
    });
    useInfinitePageFetching({ query, pages, nearby, jumpTo });
    const { failedPage, retryFailedPage } = useFailedPage(query, pages);

    const moveActiveRow = (event: KeyboardEvent) => {
        if (event.nativeEvent.isComposing || event.keyCode === COMPOSING_KEY_CODE) return;
        const next = toNextActiveRow(toRowKey(event), activeIndex, count);
        if (next === undefined) return;
        event.preventDefault();
        activateRow(next);
        scrollToIndex(next);
    };

    return {
        listRef,
        rows: toVirtualRows(slots, pages, failedPage, visible),
        total,
        totalSize,
        items: pages.flatMap(({ items }) => items),
        activeIndex,
        activeItem: findInfiniteItem(pages, activeIndex),
        activateRow,
        moveActiveRow,
        scrollToIndex,
        retryFailedPage,
    };
}
