import type { MockCatalogItem, MockCatalogPage } from "./mock-catalog-item";

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const IGNORED_MARKS = /[|()]/g;
const SPACES = /\s+/;

type MockCatalogQuery = { q: string; page?: string | null; pageSize?: string | null };

const normalize = (text: string) => text.replace(IGNORED_MARKS, " ").toLowerCase().trim();

const holdsEveryWord = (words: Array<string>) => (item: MockCatalogItem) =>
    words.every((word) => normalize(item.marketHashName).includes(word));

const startsWithFirst = (text: string) => (left: MockCatalogItem, right: MockCatalogItem) =>
    Number(!normalize(left.marketHashName).startsWith(text)) -
        Number(!normalize(right.marketHashName).startsWith(text)) ||
    left.marketHashName.localeCompare(right.marketHashName);

export function searchMockCatalog(catalog: ReadonlyArray<MockCatalogItem>, query: MockCatalogQuery): MockCatalogPage {
    const page = Number(query.page ?? FIRST_PAGE);
    const pageSize = Number(query.pageSize ?? DEFAULT_PAGE_SIZE);
    const normalized = normalize(query.q);
    const words = normalized.split(SPACES).filter(Boolean);
    const matching = catalog.filter(holdsEveryWord(words)).sort(startsWithFirst(normalized));
    const start = (page - FIRST_PAGE) * pageSize;
    return { items: matching.slice(start, start + pageSize), page, pageSize, total: matching.length };
}
