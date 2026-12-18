import type { MockTradeRecordsQuery } from "./mock-trade-record";

const QUERY_KEYS = ["page", "pageSize", "sort", "order", "status", "origin", "search", "accountId", "include"] as const;

export const readMockTradeRecordsQuery = (
    read: (key: (typeof QUERY_KEYS)[number]) => string | null,
): MockTradeRecordsQuery =>
    Object.fromEntries(
        QUERY_KEYS.map((key) => [key, read(key)]).filter(([, value]) => value !== null),
    ) as MockTradeRecordsQuery;
