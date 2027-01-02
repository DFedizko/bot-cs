import { CATALOG_LOG_EVENTS } from "../catalog.log-events";
import { PhasedItemName } from "@/contexts/shared-kernel/domain/phased-item-name";
import type { Pagination } from "@/packages/building-blocks/pagination";
import { PaginatorInMemory } from "@/packages/infrastructure/in-memory-query/paginator.in-memory";
import type { Logger } from "@/packages/application/logger";
import type { CatalogItemsCriteria, CatalogItemsDao } from "../../application/search-catalog-items/catalog-items.dao";
import type {
    CatalogItemDto,
    SearchCatalogItemsResponse,
} from "../../application/search-catalog-items/search-catalog-items.response";
import type {
    CatalogLoading,
    CatalogLookup,
    CatalogLookupResponse,
} from "../../application/look-up-catalog-items/catalog-lookup";
import type { CatalogItemWearsDao } from "../../application/list-catalog-item-wears/catalog-item-wears.dao";
import type { ListCatalogItemWearsResponse } from "../../application/list-catalog-item-wears/list-catalog-item-wears.response";
import { CatalogUnavailableError } from "../../application/search-catalog-items/catalog-unavailable.error";
import type { CatalogRow, CatalogSource } from "../sources/catalog.source";
import { CatalogSearchIndex } from "./catalog-search.index";
import { CatalogWearsIndex } from "./catalog-wears.index";

type LoadedCatalog = {
    rowsByName: ReadonlyMap<string, CatalogRow>;
    search: CatalogSearchIndex;
    wears: CatalogWearsIndex;
};

export class CatalogItemsDaoMemoryCache implements CatalogItemsDao, CatalogLookup, CatalogLoading, CatalogItemWearsDao {
    private catalog?: LoadedCatalog;
    private loading?: Promise<void>;

    constructor(
        private readonly source: CatalogSource,
        private readonly logger: Logger,
    ) {}

    warmUp(): Promise<void> {
        if (this.catalog) return Promise.resolve();
        this.loading ??= this.load().finally(() => (this.loading = undefined));
        return this.loading;
    }

    async search({ text }: CatalogItemsCriteria, pagination: Pagination): Promise<SearchCatalogItemsResponse> {
        const catalog = this.catalog;
        if (!catalog) return this.refuseWhileLoading();
        const page = PaginatorInMemory.paginate(catalog.search.matchesOf(text), pagination);
        return { ...page, items: page.items.map((row) => this.mapToDto(row)) };
    }

    async findByNames(names: readonly string[]): Promise<CatalogLookupResponse> {
        const rowsByName = this.catalog?.rowsByName;
        if (!rowsByName) return this.findNothingWhileLoading();
        const found = [...new Set(names)].map((name) => rowsByName.get(name)).filter((row) => row !== undefined);
        return { items: found.map((row) => this.mapToDto(row)) };
    }

    async listWearsOf(marketHashName: string): Promise<ListCatalogItemWearsResponse> {
        const catalog = this.catalog;
        if (!catalog) return this.refuseWhileLoading();
        const item = catalog.rowsByName.get(marketHashName);
        const wears = item ? catalog.wears.wearsOf(item) : [];
        const phases = item ? catalog.wears.phasesOf(item) : [];
        return { items: wears.map((row) => this.mapToDto(row)), phases: phases.map((row) => this.mapToDto(row)) };
    }

    private async load(): Promise<void> {
        try {
            const rows = await this.source.load();
            this.catalog = this.indexCatalog(rows.map((row) => ({ ...row })));
            this.logger.info(CATALOG_LOG_EVENTS.LOADED, { items: rows.length });
        } catch (error) {
            this.logger.error(CATALOG_LOG_EVENTS.LOAD_FAILED, {}, error);
        }
    }

    private indexCatalog(rows: readonly CatalogRow[]): LoadedCatalog {
        return {
            rowsByName: new Map(rows.map((row) => [row.marketHashName, row])),
            search: new CatalogSearchIndex(rows.filter((row) => this.canBeWanted(row))),
            wears: new CatalogWearsIndex(rows),
        };
    }

    private canBeWanted({ marketHashName }: CatalogRow): boolean {
        return !PhasedItemName.read(marketHashName).lacksPhase();
    }

    private findNothingWhileLoading(): CatalogLookupResponse {
        void this.warmUp();
        return { items: [] };
    }

    private refuseWhileLoading(): never {
        void this.warmUp();
        throw new CatalogUnavailableError();
    }

    private mapToDto(row: CatalogRow): CatalogItemDto {
        const { type, marketHashName, name, rarity, imageUrl, weapon, skin, wear, stattrak, souvenir, phase } = row;
        return { type, marketHashName, name, rarity, imageUrl, weapon, skin, wear, stattrak, souvenir, phase };
    }
}
