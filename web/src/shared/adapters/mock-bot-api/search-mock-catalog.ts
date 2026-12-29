import { lacksDopplerPhase } from "@/shared/model/doppler-phase/lacks-doppler-phase";
import { holdsMockText } from "./holds-mock-text";
import { normalizeMockText } from "./normalize-mock-text";
import type { MockCatalogItem, MockCatalogPage } from "./mock-catalog-item";

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

type MockCatalogQuery = { q: string; page?: string | null; pageSize?: string | null };

const startsWithFirst = (text: string) => (left: MockCatalogItem, right: MockCatalogItem) =>
    Number(!normalizeMockText(left.marketHashName).startsWith(text)) -
        Number(!normalizeMockText(right.marketHashName).startsWith(text)) ||
    left.marketHashName.localeCompare(right.marketHashName);

export function searchMockCatalog(catalog: ReadonlyArray<MockCatalogItem>, query: MockCatalogQuery): MockCatalogPage {
    const page = Number(query.page ?? FIRST_PAGE);
    const pageSize = Number(query.pageSize ?? DEFAULT_PAGE_SIZE);
    const normalized = normalizeMockText(query.q);
    const matching = catalog
        .filter(({ marketHashName }) => !lacksDopplerPhase(marketHashName) && holdsMockText(marketHashName, query.q))
        .sort(startsWithFirst(normalized));
    const start = (page - FIRST_PAGE) * pageSize;
    return { items: matching.slice(start, start + pageSize), page, pageSize, total: matching.length };
}
