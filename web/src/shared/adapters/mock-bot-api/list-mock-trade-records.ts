import type { Currency } from "@/shared/model/currency/currency";
import { compareMockTradeRecords } from "./compare-mock-trade-records";
import type { MockTradeRecord, MockTradeRecordsPage, MockTradeRecordsQuery } from "./mock-trade-record";
import { toMockMinorUnits } from "./to-mock-minor-units";

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const DAILY_RETURN = "dailyReturn";

const matches = (query: MockTradeRecordsQuery) => (record: MockTradeRecord) =>
    (query.accountId === undefined || String(record.accountId) === query.accountId) &&
    (query.status === undefined || record.status === query.status) &&
    (query.origin === undefined || record.origin === query.origin) &&
    (query.search === undefined || record.marketHashName.toLowerCase().includes(query.search.toLowerCase()));

const convert = (coinCents: number | null, currency: Currency) =>
    coinCents === null ? null : toMockMinorUnits(coinCents, currency);

const showIn = (record: MockTradeRecord, currency: Currency): MockTradeRecord => ({
    ...record,
    purchaseCents: convert(record.purchaseCents, currency),
    purchaseReferenceCents: convert(record.purchaseReferenceCents, currency),
    listedCents: convert(record.listedCents, currency),
    listedReferenceCents: convert(record.listedReferenceCents, currency),
    saleCents: convert(record.saleCents, currency),
    saleReferenceCents: convert(record.saleReferenceCents, currency),
    creditedCents: convert(record.creditedCents, currency),
    profitCents: convert(record.profitCents, currency),
});

const showReturns = (record: MockTradeRecord, query: MockTradeRecordsQuery): MockTradeRecord => {
    const { dailyReturnPpm, ...rest } = record;
    return query.include?.split(",").includes(DAILY_RETURN) ? { ...rest, dailyReturnPpm } : rest;
};

export function listMockTradeRecords(
    records: ReadonlyArray<MockTradeRecord>,
    query: MockTradeRecordsQuery,
    currency: Currency | null,
): MockTradeRecordsPage {
    const page = Number(query.page ?? FIRST_PAGE);
    const pageSize = Number(query.pageSize ?? DEFAULT_PAGE_SIZE);
    const matching = records.filter(matches(query)).sort(compareMockTradeRecords(query));
    const start = (page - FIRST_PAGE) * pageSize;
    const items = matching
        .slice(start, start + pageSize)
        .map((record) => showReturns(currency ? showIn(record, currency) : record, query));
    return { items, page, pageSize, total: matching.length, ...(currency && { currency }) };
}
