import type { MockTradeRecord, MockTradeRecordsQuery } from "./mock-trade-record";

type SortField = NonNullable<MockTradeRecordsQuery["sort"]>;
type Compare = (left: MockTradeRecord, right: MockTradeRecord) => number;

const DESCENDING = -1;
const ASCENDING = 1;

const timeOf = (value: string | null) => (value === null ? null : Date.parse(value));

const VALUE_BY_FIELD: Readonly<Record<SortField, (record: MockTradeRecord) => number | null>> = {
    boughtAt: ({ boughtAt }) => timeOf(boughtAt),
    soldAt: ({ soldAt }) => timeOf(soldAt),
    aboveRecommended: ({ aboveRecommendedBps }) => aboveRecommendedBps,
    return: ({ returnBps }) => returnBps,
    dailyReturn: ({ dailyReturnPpm }) => dailyReturnPpm ?? null,
};

const compareNullsLast = (left: number | null, right: number | null, direction: number) => {
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return direction * (left - right);
};

const newestFirst: Compare = (left, right) =>
    compareNullsLast(VALUE_BY_FIELD.boughtAt(left), VALUE_BY_FIELD.boughtAt(right), DESCENDING);

export function compareMockTradeRecords(query: MockTradeRecordsQuery): Compare {
    const valueOf = VALUE_BY_FIELD[query.sort ?? "boughtAt"];
    const direction = (query.order ?? "desc") === "desc" ? DESCENDING : ASCENDING;
    return (left, right) => compareNullsLast(valueOf(left), valueOf(right), direction) || newestFirst(left, right);
}
