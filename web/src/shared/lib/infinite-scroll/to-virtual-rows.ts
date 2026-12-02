import { findInfiniteItem } from "./find-infinite-item";
import type { InfinitePage } from "./infinite-page";
import { infinitePageOf } from "./infinite-page-of";
import type { VirtualRow, VirtualSlot } from "./virtual-row";

export function toVirtualRows<TItem>(
    slots: ReadonlyArray<VirtualSlot>,
    pages: ReadonlyArray<InfinitePage<TItem>>,
    failedPage: number | null,
): Array<VirtualRow<TItem>> {
    const pageSize = pages.at(0)?.pageSize;
    return slots.map(({ index, start, size }) => {
        const item = findInfiniteItem(pages, index) ?? null;
        const failed = item === null && pageSize !== undefined && infinitePageOf(index, pageSize) === failedPage;
        return { index, start, size, item, failed };
    });
}
