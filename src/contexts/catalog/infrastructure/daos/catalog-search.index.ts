import { MarketNameSearch } from "@/contexts/shared-kernel/domain/market-name-search";
import type { CatalogRow } from "../sources/catalog.source";

type SearchableRow = { row: CatalogRow; name: string };
type Match = { row: CatalogRow; startsWithText: boolean };

export class CatalogSearchIndex {
    static readonly RECENT_TEXTS_KEPT = 8;
    private static readonly STARTS_FIRST = -1;
    private static readonly STARTS_LATER = 1;
    private readonly searchable: readonly SearchableRow[];
    private readonly recentMatches = new Map<string, readonly CatalogRow[]>();

    constructor(rows: readonly CatalogRow[]) {
        this.searchable = rows.map((row) => ({ row, name: MarketNameSearch.normalize(row.marketHashName) }));
    }

    matchesOf(text: string): readonly CatalogRow[] {
        const search = new MarketNameSearch(text);
        const key = search.getText();
        const found = this.recentMatches.get(key) ?? this.sortMatches(search);
        this.keepRecent(key, found);
        return found;
    }

    private sortMatches(search: MarketNameSearch): readonly CatalogRow[] {
        const matches = this.searchable.map((each) => this.matchOf(each, search)).filter((match) => !!match);
        return matches.toSorted((first, second) => this.compare(first, second)).map(({ row }) => row);
    }

    private matchOf({ row, name }: SearchableRow, search: MarketNameSearch): Match | undefined {
        return search.matches(name) ? { row, startsWithText: search.startsName(name) } : undefined;
    }

    private compare(first: Match, second: Match): number {
        if (first.startsWithText !== second.startsWithText)
            return first.startsWithText ? CatalogSearchIndex.STARTS_FIRST : CatalogSearchIndex.STARTS_LATER;
        return first.row.marketHashName.localeCompare(second.row.marketHashName);
    }

    private keepRecent(key: string, found: readonly CatalogRow[]): void {
        this.recentMatches.delete(key);
        this.recentMatches.set(key, found);
        const [oldest] = this.recentMatches.keys();
        if (this.recentMatches.size > CatalogSearchIndex.RECENT_TEXTS_KEPT && oldest !== undefined)
            this.recentMatches.delete(oldest);
    }
}
