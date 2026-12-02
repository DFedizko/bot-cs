import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";

const FIRST_PAGE = 1;
const NO_ITEMS = 0;

type FakePagerOptions = { total: number; pageSize: number };

const FIRST_KEY = "first";
const FIRST_KEY_LABEL = "Item";
const OTHER_KEY_LABEL = "Other";

const itemsOf = (page: number, key: string, { total, pageSize }: FakePagerOptions) =>
    Array.from(
        { length: Math.max(Math.min(pageSize, total - (page - FIRST_PAGE) * pageSize), NO_ITEMS) },
        (_, offset) =>
            `${key === FIRST_KEY ? FIRST_KEY_LABEL : OTHER_KEY_LABEL} ${(page - FIRST_PAGE) * pageSize + offset}`,
    );

export function createFakePager(options: FakePagerOptions) {
    const asked: Array<number> = [];
    const held: Array<() => void> = [];
    const state = { holding: false, broken: new Set<number>() };
    const answer = (page: number, key: string): InfinitePage<string> => ({
        items: itemsOf(page, key, options),
        page,
        ...options,
    });
    const fetchPage = (page: number, key = FIRST_KEY) => {
        asked.push(page);
        if (state.broken.has(page)) return Promise.reject(new Error(`Page ${page} failed`));
        if (!state.holding) return Promise.resolve(answer(page, key));
        return new Promise<InfinitePage<string>>((resolve) => held.push(() => resolve(answer(page, key))));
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
