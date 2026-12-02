import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";

const PAGE_SIZE = 3;
const TOTAL = 8;
const FIRST_PAGE = 1;
const NO_ITEMS = 0;

const nameOf = (index: number) => `Item ${index}`;

const itemsOf = (page: number, pageSize: number, total: number) =>
    Array.from(
        { length: Math.max(Math.min(pageSize, total - (page - FIRST_PAGE) * pageSize), NO_ITEMS) },
        (_, offset) => nameOf((page - FIRST_PAGE) * pageSize + offset),
    );

export const infinitePageBuilder = (overrides: Partial<InfinitePage<string>> = {}): InfinitePage<string> => {
    const page = overrides.page ?? FIRST_PAGE;
    const pageSize = overrides.pageSize ?? PAGE_SIZE;
    const total = overrides.total ?? TOTAL;
    return { items: itemsOf(page, pageSize, total), page, pageSize, total, ...overrides };
};
