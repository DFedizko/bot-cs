import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";

const FIRST_PAGE = 1;
const NO_ITEMS = 0;

type FakePagerOptions = { total: number; pageSize: number };

const itemsOf = (page: number, { total, pageSize }: FakePagerOptions) =>
    Array.from(
        { length: Math.max(Math.min(pageSize, total - (page - FIRST_PAGE) * pageSize), NO_ITEMS) },
        (_, offset) => `Item ${(page - FIRST_PAGE) * pageSize + offset}`,
    );

export function createFakePager(options: FakePagerOptions) {
    const asked: Array<number> = [];
    const held: Array<() => void> = [];
    const state = { holding: false, broken: new Set<number>() };
    const answer = (page: number): InfinitePage<string> => ({ items: itemsOf(page, options), page, ...options });
    const fetchPage = (page: number) => {
        asked.push(page);
        if (state.broken.has(page)) return Promise.reject(new Error(`Page ${page} failed`));
        if (!state.holding) return Promise.resolve(answer(page));
        return new Promise<InfinitePage<string>>((resolve) => held.push(() => resolve(answer(page))));
    };
    return {
        fetchPage,
        asked,
        hold: () => (state.holding = true),
        breakPage: (page: number) => state.broken.add(page),
        mend: () => state.broken.clear(),
        release: () => held.splice(NO_ITEMS).forEach((resolve) => resolve()),
    };
}
