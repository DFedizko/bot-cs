import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import type { Range } from "@tanstack/react-virtual";
import { useEffect, useState } from "react";
import { includeActiveRow } from "@/shared/lib/infinite-scroll/include-active-row";
import type { RowSpan } from "@/shared/lib/infinite-scroll/row-span";

type VirtualRowsOptions = {
    count: number;
    activeIndex: number;
    resetKey: unknown;
    rowHeight: number;
    overscan: number;
};

const NO_ROWS = 0;
const FIRST_ROW = 0;
const LAST_ROW_OFFSET = 1;

export function useVirtualRows({ count, activeIndex, resetKey, rowHeight, overscan }: VirtualRowsOptions) {
    const [list, setList] = useState<HTMLElement | null>(null);
    const virtualizer = useVirtualizer({
        count,
        getScrollElement: () => list,
        estimateSize: () => rowHeight,
        overscan,
        rangeExtractor: (range: Range) =>
            count === NO_ROWS
                ? defaultRangeExtractor(range)
                : includeActiveRow(defaultRangeExtractor(range), activeIndex),
    });
    const hasRows = count > NO_ROWS;
    useEffect(() => {
        if (hasRows) virtualizer.scrollToIndex(FIRST_ROW);
    }, [virtualizer, resetKey, hasRows]);
    const range = virtualizer.range;
    const nearby: RowSpan | null = range
        ? {
              first: Math.max(range.startIndex - overscan, FIRST_ROW),
              last: Math.min(range.endIndex + overscan, count - LAST_ROW_OFFSET),
          }
        : null;
    return {
        listRef: setList,
        scrollToIndex: (index: number) => virtualizer.scrollToIndex(index),
        slots: virtualizer.getVirtualItems(),
        nearby,
        totalSize: virtualizer.getTotalSize(),
    };
}
