import { and, asc, desc, eq, gt, isNull, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { FIRST_PAGE, type Pagination } from "@/packages/building-blocks/pagination";
import type { Paginated } from "@/packages/building-blocks/paginated";
import { DESCENDING, type SortOrder } from "@/packages/building-blocks/sort";
import type { TradeRecordReading } from "../../application/trade-record.dto";
import type { TradeRecordsCriteria, TradeRecordsDao } from "../../application/list-trade-records/trade-records.dao";
import type {
    TradeRecordsFilters,
    TradeRecordsSort,
    TradeRecordsSortField,
} from "../../application/list-trade-records/list-trade-records.query";
import type { TradeRecordRow } from "../../infrastructure/daos/trade-record.row";
import { TradeRecordReadingMapper } from "../../infrastructure/persistence/trade-record-reading.mapper";
import { tradeRecords as records } from "../persistence/trade-records.schema";

export class TradeRecordsDaoDrizzle implements TradeRecordsDao {
    private static readonly SORT_COLUMNS: Record<TradeRecordsSortField, SQLWrapper> = {
        boughtAt: records.boughtAt,
        soldAt: records.soldAt,
        aboveRecommended: records.purchaseAboveRecommendedBps,
        return: records.returnBps,
        dailyReturn: records.dailyReturnPpm,
    };
    private static readonly NOT_FOUND = 0;
    private static readonly NEWEST_FIRST = [desc(records.boughtAt), desc(records.tradeRecordId)];

    constructor(private readonly database: DrizzleDatabase) {}

    async list(
        { filters, sort }: TradeRecordsCriteria,
        { page, pageSize }: Pagination,
    ): Promise<Paginated<TradeRecordReading>> {
        const where = this.matching(filters);
        const rows = this.database
            .select()
            .from(records)
            .where(where)
            .orderBy(...this.orderFor(sort), ...TradeRecordsDaoDrizzle.NEWEST_FIRST)
            .limit(pageSize)
            .offset((page - FIRST_PAGE) * pageSize)
            .all() as TradeRecordRow[];
        const total = await this.database.$count(records, where);
        return { items: rows.map((row) => TradeRecordReadingMapper.toReading(row)), page, pageSize, total };
    }

    private matching(filters: TradeRecordsFilters = {}): SQL | undefined {
        return and(
            this.equalTo(records.status, filters.status),
            this.equalTo(records.accountId, filters.accountId),
            this.equalTo(records.marketHashName, filters.marketHashName),
            this.equalTo(records.origin, filters.origin),
            this.containing(filters.search),
        );
    }

    private equalTo<TValue>(column: Parameters<typeof eq>[0], value: TValue | undefined): SQL | undefined {
        return value === undefined ? undefined : eq(column, value);
    }

    private containing(search: string | undefined): SQL | undefined {
        if (search === undefined) return undefined;
        const position = sql`instr(lower(${records.marketHashName}), ${search.toLowerCase()})`;
        return gt(position, TradeRecordsDaoDrizzle.NOT_FOUND);
    }

    private orderFor({ field, order }: TradeRecordsSort): SQL[] {
        const column = TradeRecordsDaoDrizzle.SORT_COLUMNS[field];
        return [asc(isNull(column)), this.inOrder(column, order)];
    }

    private inOrder(column: SQLWrapper, order: SortOrder): SQL {
        return order === DESCENDING ? desc(column) : asc(column);
    }
}
