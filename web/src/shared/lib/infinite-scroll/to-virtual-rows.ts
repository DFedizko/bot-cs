import { findInfiniteItem } from "./find-infinite-item";
import type { InfinitePage } from "./infinite-page";
import { infinitePageOf } from "./infinite-page-of";
import type { RowSpan } from "./row-span";
import type { VirtualRow, VirtualSlot } from "./virtual-row";

type LoadedRow<TItem> = VirtualSlot & { item: TItem | null };

const NO_ROW = undefined;

const isShown = (index: number, visible: RowSpan | null) =>
    visible === null || (index >= visible.first && index <= visible.last);

function findErrorRow<TItem>(
    rows: ReadonlyArray<LoadedRow<TItem>>,
    pages: ReadonlyArray<InfinitePage<TItem>>,
    failedPage: number | null,
    visible: RowSpan | null,
): number | undefined {
    const first = pages.at(0);
    if (!first || failedPage === null) return NO_ROW;
    const failedRows = rows.filter(
        ({ index, item }) => item === null && infinitePageOf(index, first.pageSize) === failedPage,
    );
    const shownRows = failedRows.filter(({ index }) => isShown(index, visible));
    const candidates = shownRows.length > 0 ? shownRows : failedRows;
    const isEarlierPage = failedPage < first.page;
    return (isEarlierPage ? candidates.at(-1) : candidates.at(0))?.index;
}

export function toVirtualRows<TItem>(
    slots: ReadonlyArray<VirtualSlot>,
    pages: ReadonlyArray<InfinitePage<TItem>>,
    failedPage: number | null,
    visible: RowSpan | null,
): Array<VirtualRow<TItem>> {
    const rows = slots.map(({ index, start, size }) => ({
        index,
        start,
        size,
        item: findInfiniteItem(pages, index) ?? null,
    }));
    const errorRow = findErrorRow(rows, pages, failedPage, visible);
    return rows.map((row) => ({ ...row, failed: row.index === errorRow }));
}
