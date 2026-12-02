import { findInfiniteItem } from "./find-infinite-item";
import type { InfinitePage } from "./infinite-page";
import { infinitePageOf } from "./infinite-page-of";
import type { VirtualRow, VirtualSlot } from "./virtual-row";

const NOT_FOUND = -1;

export function toVirtualRows<TItem>(
    slots: ReadonlyArray<VirtualSlot>,
    pages: ReadonlyArray<InfinitePage<TItem>>,
    failedPage: number | null,
): Array<VirtualRow<TItem>> {
    const pageSize = pages.at(0)?.pageSize;
    const rows = slots.map(({ index, start, size }) => ({
        index,
        start,
        size,
        item: findInfiniteItem(pages, index) ?? null,
    }));
    const isOnFailedPage = ({ index, item }: (typeof rows)[number]) =>
        item === null && pageSize !== undefined && infinitePageOf(index, pageSize) === failedPage;
    const firstFailed = rows.findIndex(isOnFailedPage);
    return rows.map((row, position) => ({ ...row, failed: firstFailed !== NOT_FOUND && position === firstFailed }));
}
