import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { FIRST_PAGE, type Pagination } from "@/packages/building-blocks/pagination";
import type { Paginated } from "@/packages/building-blocks/paginated";
import { MarketNameSearch } from "@/contexts/shared-kernel/domain/market-name-search";
import { DESCENDING, type SortOrder } from "@/packages/building-blocks/sort";
import { PaginatorInMemory } from "@/packages/infrastructure/in-memory-query/paginator.in-memory";
import type { WantedItemsCriteria, WantedItemsDao } from "../../application/list-wanted-items/wanted-items.dao";
import type {
    WantedItemsFilters,
    WantedItemsSort,
    WantedItemsSortField,
} from "../../application/list-wanted-items/list-wanted-items.query";
import type { CatalogDetailsGateway } from "../../application/list-wanted-items/catalog-details.gateway";
import type {
    ListWantedItemsResponse,
    WantedItemCounts,
    WantedItemDto,
} from "../../application/list-wanted-items/list-wanted-items.response";
import { MaxForType } from "../../domain/wanted-item/max-for/max-for";
import type { WantedItemEntry, WantedItemListRow } from "../../infrastructure/persistence/wanted-item-list.row";
import { WantedItemDtoMapper } from "../../infrastructure/persistence/wanted-item-dto.mapper";
import { WantedItemEntriesRaritySorter } from "../../infrastructure/persistence/wanted-item-entries.rarity-sorter";
import { biddingWantedItems as items } from "../persistence/wanted-items.schema";

type ColumnSortField = Exclude<WantedItemsSortField, typeof WantedItemsDaoDrizzle.RARITY>;

type Counted = { all: number; enabled: number };

export class WantedItemsDaoDrizzle implements WantedItemsDao {
    static readonly RARITY = "rarity";
    private static readonly PERCENTAGE_RANK = 0;
    private static readonly VALUE_RANK = 1;
    private static readonly MAX_TYPE_RANK = sql`CASE WHEN ${items.maxForType} = ${sql.raw(`'${MaxForType.PERCENTAGE}'`)} THEN ${sql.raw(String(WantedItemsDaoDrizzle.PERCENTAGE_RANK))} ELSE ${sql.raw(String(WantedItemsDaoDrizzle.VALUE_RANK))} END`;
    private static readonly MAX_AMOUNT = sql`COALESCE(CAST(${items.maxForPercentage} AS REAL), ${items.maxForValueCents})`;
    private static readonly ORDER_BY: Record<ColumnSortField, SQL[]> = {
        addedAt: [sql`${items.addedAt}`],
        name: [sql`${items.marketHashName}`],
        max: [WantedItemsDaoDrizzle.MAX_TYPE_RANK, WantedItemsDaoDrizzle.MAX_AMOUNT],
    };
    private static readonly NEWEST_FIRST = [desc(items.addedAt), desc(sql`rowid`)];
    private static readonly LISTED_COLUMNS = {
        marketHashName: items.marketHashName,
        maxForType: items.maxForType,
        maxForPercentage: items.maxForPercentage,
        maxForValueCents: items.maxForValueCents,
        enabled: items.enabled,
        addedAt: items.addedAt,
    };

    constructor(
        private readonly database: DrizzleDatabase,
        private readonly catalog: CatalogDetailsGateway,
    ) {}

    async list(criteria: WantedItemsCriteria, pagination: Pagination): Promise<ListWantedItemsResponse> {
        const counts = this.countAll(criteria.accountId);
        const page = this.isByRarity(criteria.sort)
            ? await this.pageByRarity(criteria, pagination)
            : await this.pageByColumns(criteria, pagination);
        return { ...page, counts };
    }

    private countAll(accountId: number): WantedItemCounts {
        const { all, enabled } = this.database
            .select({ all: sql<number>`COUNT(*)`, enabled: sql<number>`COALESCE(SUM(${items.enabled}), 0)` })
            .from(items)
            .where(eq(items.accountId, accountId))
            .get() as Counted;
        return { all, enabled, disabled: all - enabled };
    }

    private isByRarity({ field }: WantedItemsSort): boolean {
        return field === WantedItemsDaoDrizzle.RARITY;
    }

    private async pageByRarity(
        { accountId, filters, sort }: WantedItemsCriteria,
        pagination: Pagination,
    ): Promise<Paginated<WantedItemDto>> {
        const rows = this.selectListed()
            .where(this.matching(accountId, filters))
            .orderBy(...WantedItemsDaoDrizzle.NEWEST_FIRST)
            .all();
        const sorted = WantedItemEntriesRaritySorter.sort(await this.withCatalog(rows), sort.order);
        const page = PaginatorInMemory.paginate(sorted, pagination);
        return { ...page, items: page.items.map((entry) => WantedItemDtoMapper.toDto(entry)) };
    }

    private selectListed() {
        return this.database.select(WantedItemsDaoDrizzle.LISTED_COLUMNS).from(items);
    }

    private matching(accountId: number, filters?: WantedItemsFilters): SQL | undefined {
        const { enabled, names, q } = filters ?? {};
        return and(
            eq(items.accountId, accountId),
            enabled === undefined ? undefined : eq(items.enabled, enabled),
            names === undefined ? undefined : this.namedOneOf(names),
            q === undefined ? undefined : this.namedOneOf(this.namesHolding(accountId, q)),
        );
    }

    private namedOneOf(names: string[]): SQL {
        return sql`${items.marketHashName} IN (SELECT value FROM json_each(${JSON.stringify(names)}))`;
    }

    private namesHolding(accountId: number, text: string): string[] {
        const search = new MarketNameSearch(text);
        return this.database
            .select({ name: items.marketHashName })
            .from(items)
            .where(eq(items.accountId, accountId))
            .all()
            .map(({ name }) => name)
            .filter((name) => search.matches(MarketNameSearch.normalize(name)));
    }

    private async withCatalog(rows: WantedItemListRow[]): Promise<WantedItemEntry[]> {
        const details = await this.catalog.findByNames(rows.map(({ marketHashName }) => marketHashName));
        return rows.map((row) => ({ row, catalog: details.get(row.marketHashName) ?? null }));
    }

    private async pageByColumns(
        { accountId, filters, sort }: WantedItemsCriteria,
        { page, pageSize }: Pagination,
    ): Promise<Paginated<WantedItemDto>> {
        const where = this.matching(accountId, filters);
        const total = this.database.$count(items, where);
        const rows = this.selectListed()
            .where(where)
            .orderBy(...this.orderFor(sort), ...WantedItemsDaoDrizzle.NEWEST_FIRST)
            .limit(pageSize)
            .offset((page - FIRST_PAGE) * pageSize)
            .all();
        const entries = await this.withCatalog(rows);
        return { items: entries.map((entry) => WantedItemDtoMapper.toDto(entry)), page, pageSize, total: await total };
    }

    private orderFor({ field, order }: WantedItemsSort): SQL[] {
        const columns = WantedItemsDaoDrizzle.ORDER_BY[field as ColumnSortField];
        return columns.map((column) => this.inOrder(column, order));
    }

    private inOrder(column: SQL, order: SortOrder): SQL {
        return order === DESCENDING ? desc(column) : asc(column);
    }
}
