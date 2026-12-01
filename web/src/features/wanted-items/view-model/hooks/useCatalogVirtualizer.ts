import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import type { Range } from "@tanstack/react-virtual";
import { useEffect, useState } from "react";
import { CATALOG_ROW_HEIGHT } from "../../model/catalog-row-height";
import { includeActiveRow } from "../../model/include-active-row";

const OVERSCAN = 4;
const NO_ROWS = 0;
const FIRST_ROW = 0;
const LAST_ROW_OFFSET = 1;

const toNearbyRows = ({ startIndex, endIndex }: { startIndex: number; endIndex: number }, count: number) => ({
    first: Math.max(startIndex - OVERSCAN, FIRST_ROW),
    last: Math.min(endIndex + OVERSCAN, count - LAST_ROW_OFFSET),
});

export function useCatalogVirtualizer(count: number, activeIndex: number, searched: string | null) {
    const [list, setList] = useState<HTMLElement | null>(null);
    const virtualizer = useVirtualizer({
        count,
        getScrollElement: () => list,
        estimateSize: () => CATALOG_ROW_HEIGHT,
        overscan: OVERSCAN,
        rangeExtractor: (range: Range) =>
            count === NO_ROWS
                ? defaultRangeExtractor(range)
                : includeActiveRow(defaultRangeExtractor(range), activeIndex),
    });
    const hasRows = count > NO_ROWS;
    useEffect(() => {
        if (hasRows) virtualizer.scrollToIndex(FIRST_ROW);
    }, [virtualizer, searched, hasRows]);
    const slots = virtualizer.getVirtualItems();
    const range = virtualizer.range;
    return {
        listRef: setList,
        scrollToRow: (index: number) => virtualizer.scrollToIndex(index),
        slots,
        nearby: range ? toNearbyRows(range, count) : null,
        totalSize: virtualizer.getTotalSize(),
    };
}
