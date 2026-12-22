import { creditedMockTrades } from "./credited-mock-trades";
import { MOCK_BUCKET_SIZES } from "./mock-bucket-sizes";
import { mockBucketStarts } from "./mock-bucket-starts";
import type { MockDashboardPeriod, MockProfitTimeline } from "./mock-dashboard";
import type { MockTradeRecord } from "./mock-trade-record";

const NONE = 0;
const LABEL_START = 0;

export function chartMockProfit(
    records: ReadonlyArray<MockTradeRecord>,
    period: MockDashboardPeriod,
): MockProfitTimeline {
    const bucket = MOCK_BUCKET_SIZES.find(({ upToMs }) => period.to - period.from <= upToMs) ?? MOCK_BUCKET_SIZES[NONE];
    const labelOf = (iso: string) => `${iso.slice(LABEL_START, bucket.labelLength)}${bucket.suffix}`;
    const profits = creditedMockTrades(records, period).reduce((byBucket, { creditedAt, profitCents }) => {
        const label = labelOf(creditedAt ?? "");
        return byBucket.set(label, (byBucket.get(label) ?? NONE) + (profitCents ?? NONE));
    }, new Map<string, number>());
    const labels = mockBucketStarts(bucket.size, period.from, period.to).map(labelOf);
    const buckets = [...new Set(labels)].map((label) => ({ bucket: label, profitCents: profits.get(label) ?? NONE }));
    return { bucketSize: bucket.size, timeZone: period.timeZone, buckets };
}
