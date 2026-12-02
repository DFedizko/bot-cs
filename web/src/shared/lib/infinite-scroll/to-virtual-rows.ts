import { findInfiniteItem } from "./find-infinite-item";
import type { InfinitePage } from "./infinite-page";
import type { VirtualRow, VirtualSlot } from "./virtual-row";

export const toVirtualRows = <TItem>(
    slots: ReadonlyArray<VirtualSlot>,
    pages: ReadonlyArray<InfinitePage<TItem>>,
): Array<VirtualRow<TItem>> =>
    slots.map(({ index, start, size }) => ({ index, start, size, item: findInfiniteItem(pages, index) ?? null }));
