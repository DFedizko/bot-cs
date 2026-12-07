import type { Pagination } from "@/packages/building-blocks/pagination";
import { PaginatorInMemory } from "@/packages/infrastructure/in-memory-query/paginator.in-memory";
import type { Logger } from "@/packages/application/logger";
import type { CatalogItemsCriteria, CatalogItemsDao } from "../../application/search-catalog-items/catalog-items.dao";
import type {
    CatalogItemDto,
    SearchCatalogItemsResponse,
} from "../../application/search-catalog-items/search-catalog-items.response";
import type { CatalogLookup, CatalogLookupResponse } from "../../application/look-up-catalog-items/catalog-lookup";
import type { CatalogItemWearsDao } from "../../application/list-catalog-item-wears/catalog-item-wears.dao";
import type { ListCatalogItemWearsResponse } from "../../application/list-catalog-item-wears/list-catalog-item-wears.response";
import { CatalogUnavailableError } from "../../application/search-catalog-items/catalog-unavailable.error";
import type { CatalogRow, CatalogSource } from "../sources/catalog.source";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { RankComparator } from "@/packages/infrastructure/in-memory-query/comparators/rank.comparator";

type Match = { row: CatalogRow; startsWithText: boolean };

const IGNORED_SYMBOLS = /[|()]/g;
const WHITESPACE = /\s+/;
const WORD_SEPARATOR = " ";
const STARTS_FIRST = -1;
const STARTS_LATER = 1;

export class CatalogItemsDaoMemoryCache implements CatalogItemsDao, CatalogLookup, CatalogItemWearsDao {
    private static readonly RECENT_TEXTS_KEPT = 8;
    private static readonly WEAR_ORDER: readonly WearName[] = [
        WearName.FACTORY_NEW,
        WearName.MINIMAL_WEAR,
        WearName.FIELD_TESTED,
        WearName.WELL_WORN,
        WearName.BATTLE_SCARRED,
    ];
    private static readonly BEST_WEAR_FIRST = new RankComparator<CatalogRow, WearName>(
        ({ wear }) => wear,
        CatalogItemsDaoMemoryCache.WEAR_ORDER,
        CatalogItemsDaoMemoryCache.WEAR_ORDER.length,
    );
    private readonly recentMatches = new Map<string, CatalogRow[]>();
    private rows?: readonly CatalogRow[];
    private rowsByName?: ReadonlyMap<string, CatalogRow>;
    private loading?: Promise<void>;

    constructor(
        private readonly source: CatalogSource,
        private readonly logger: Logger,
    ) {}

    warmUp(): Promise<void> {
        if (this.rows) return Promise.resolve();
        this.loading ??= this.load().finally(() => (this.loading = undefined));
        return this.loading;
    }

    async search({ text }: CatalogItemsCriteria, pagination: Pagination): Promise<SearchCatalogItemsResponse> {
        const rows = this.rows;
        if (!rows) return this.refuseWhileLoading();
        const page = PaginatorInMemory.paginate(this.sortedMatchesOf(rows, text), pagination);
        return { ...page, items: page.items.map((row) => this.mapToDto(row)) };
    }

    async findByNames(names: readonly string[]): Promise<CatalogLookupResponse> {
        const rowsByName = this.rowsByName;
        if (!rowsByName) return this.findNothingWhileLoading();
        const found = [...new Set(names)].map((name) => rowsByName.get(name)).filter((row) => row !== undefined);
        return { items: found.map((row) => this.mapToDto(row)) };
    }

    async listWearsOf(marketHashName: string): Promise<ListCatalogItemWearsResponse> {
        const rows = this.rows;
        if (!rows) return this.refuseWhileLoading();
        const item = this.rowsByName?.get(marketHashName);
        const wears = item?.wear ? rows.filter((row) => this.isWearOf(item, row)) : [];
        const sorted = wears.toSorted((first, second) =>
            CatalogItemsDaoMemoryCache.BEST_WEAR_FIRST.compare(first, second),
        );
        return { items: sorted.map((row) => this.mapToDto(row)) };
    }

    private isWearOf(item: CatalogRow, row: CatalogRow): boolean {
        const sameVariant = row.stattrak === item.stattrak && row.souvenir === item.souvenir;
        return sameVariant && row.weapon === item.weapon && row.skin === item.skin && row.wear !== null;
    }

    private async load(): Promise<void> {
        try {
            const rows = await this.source.load();
            this.rows = rows.map((row) => ({ ...row }));
            this.rowsByName = new Map(this.rows.map((row) => [row.marketHashName, row]));
            this.logger.log(`Catalog loaded: ${rows.length} items`);
        } catch (error) {
            this.logger.log(`Could not load the catalog: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private findNothingWhileLoading(): CatalogLookupResponse {
        void this.warmUp();
        return { items: [] };
    }

    private refuseWhileLoading(): never {
        void this.warmUp();
        throw new CatalogUnavailableError();
    }

    private sortedMatchesOf(rows: readonly CatalogRow[], text: string): CatalogRow[] {
        const words = this.splitWords(text);
        const key = words.join(WORD_SEPARATOR);
        const found = this.recentMatches.get(key) ?? this.sortMatches(rows, words);
        this.keepRecent(key, found);
        return found;
    }

    private keepRecent(key: string, found: CatalogRow[]): void {
        this.recentMatches.delete(key);
        this.recentMatches.set(key, found);
        const [oldest] = this.recentMatches.keys();
        if (this.recentMatches.size > CatalogItemsDaoMemoryCache.RECENT_TEXTS_KEPT && oldest !== undefined)
            this.recentMatches.delete(oldest);
    }

    private sortMatches(rows: readonly CatalogRow[], words: string[]): CatalogRow[] {
        const matches = rows.map((row) => this.matchOf(row, words)).filter((match) => match !== undefined);
        return matches.toSorted((first, second) => this.compare(first, second)).map(({ row }) => row);
    }

    private matchOf(row: CatalogRow, words: string[]): Match | undefined {
        const name = this.splitWords(row.marketHashName).join(WORD_SEPARATOR);
        const holdsEveryWord = words.length > 0 && words.every((word) => name.includes(word));
        return holdsEveryWord ? { row, startsWithText: name.startsWith(words.join(WORD_SEPARATOR)) } : undefined;
    }

    private compare(first: Match, second: Match): number {
        if (first.startsWithText !== second.startsWithText) return first.startsWithText ? STARTS_FIRST : STARTS_LATER;
        return first.row.marketHashName.localeCompare(second.row.marketHashName);
    }

    private splitWords(text: string): string[] {
        return text
            .toLowerCase()
            .replace(IGNORED_SYMBOLS, WORD_SEPARATOR)
            .split(WHITESPACE)
            .filter((word) => word.length > 0);
    }

    private mapToDto(row: CatalogRow): CatalogItemDto {
        const { type, marketHashName, name, rarity, imageUrl, weapon, skin, wear, stattrak, souvenir } = row;
        return { type, marketHashName, name, rarity, imageUrl, weapon, skin, wear, stattrak, souvenir };
    }
}
