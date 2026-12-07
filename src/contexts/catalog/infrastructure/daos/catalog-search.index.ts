import type { CatalogRow } from "../sources/catalog.source";

type SearchableRow = { row: CatalogRow; name: string };
type Match = { row: CatalogRow; startsWithText: boolean };

export class CatalogSearchIndex {
    static readonly RECENT_TEXTS_KEPT = 8;
    private static readonly IGNORED_SYMBOLS = /[|()]/g;
    private static readonly WHITESPACE = /\s+/;
    private static readonly WORD_SEPARATOR = " ";
    private static readonly STARTS_FIRST = -1;
    private static readonly STARTS_LATER = 1;
    private readonly searchable: readonly SearchableRow[];
    private readonly recentMatches = new Map<string, readonly CatalogRow[]>();

    constructor(rows: readonly CatalogRow[]) {
        this.searchable = rows.map((row) => ({ row, name: this.normalize(row.marketHashName) }));
    }

    matchesOf(text: string): readonly CatalogRow[] {
        const key = this.normalize(text);
        const found = this.recentMatches.get(key) ?? this.sortMatches(key);
        this.keepRecent(key, found);
        return found;
    }

    private normalize(text: string): string {
        return text
            .toLowerCase()
            .replace(CatalogSearchIndex.IGNORED_SYMBOLS, CatalogSearchIndex.WORD_SEPARATOR)
            .split(CatalogSearchIndex.WHITESPACE)
            .filter((word) => word.length > 0)
            .join(CatalogSearchIndex.WORD_SEPARATOR);
    }

    private sortMatches(text: string): readonly CatalogRow[] {
        const words = text.split(CatalogSearchIndex.WORD_SEPARATOR).filter((word) => word.length > 0);
        const matches = this.searchable.map((each) => this.matchOf(each, text, words)).filter((match) => !!match);
        return matches.toSorted((first, second) => this.compare(first, second)).map(({ row }) => row);
    }

    private matchOf({ row, name }: SearchableRow, text: string, words: string[]): Match | undefined {
        const holdsEveryWord = words.length > 0 && words.every((word) => name.includes(word));
        return holdsEveryWord ? { row, startsWithText: name.startsWith(text) } : undefined;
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
