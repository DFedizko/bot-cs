import { describe, expect, it } from "bun:test";
import { toProfitPoints } from "@/features/dashboard/model/to-profit-points";

const bucketOf = (bucket: string, profitCents = 0) => ({ bucket, profitCents });

describe("toProfitPoints", () => {
    it.each([
        ["hour", "2026-12-21T13:00", "13:00", "Dec 21, 13:00"],
        ["day", "2026-12-01", "Dec 1", "Dec 1, 2026"],
        ["month", "2026-11", "Nov", "Nov 2026"],
        ["year", "2025", "2025", "2025"],
    ] as const)("Should name a %s bucket on the axis and in the tooltip", (bucketSize, bucket, tick, title) => {
        const [point] = toProfitPoints({ bucketSize, buckets: [bucketOf(bucket)], currency: "COIN" });

        expect([point.tick, point.title]).toEqual([tick, title]);
    });

    it("Should give each bucket its signed profit and tone", () => {
        const points = toProfitPoints({
            bucketSize: "day",
            buckets: [bucketOf("2026-12-01", 1250), bucketOf("2026-12-02", -300)],
            currency: "USD",
        });

        expect(points.map(({ value, text, tone }) => [value, text, tone])).toEqual([
            [12.5, "+$12.50", "positive"],
            [-3, "-$3.00", "negative"],
        ]);
    });
});
