import type { RowSpan } from "./row-span";

type VisibleRange = { startIndex: number; endIndex: number };

const FIRST_ROW = 0;
const LAST_ROW_OFFSET = 1;

export const toNearbyRows = ({ startIndex, endIndex }: VisibleRange, overscan: number, count: number): RowSpan => ({
    first: Math.max(startIndex - overscan, FIRST_ROW),
    last: Math.min(endIndex + overscan, count - LAST_ROW_OFFSET),
});
