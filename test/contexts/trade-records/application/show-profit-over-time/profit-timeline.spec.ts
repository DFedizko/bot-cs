import { ProfitTimeline } from "@/contexts/trade-records/application/show-profit-over-time/profit-timeline";
import { BucketSize } from "@/contexts/trade-records/application/show-profit-over-time/time-bucket";

const UTC = "UTC";
const SAO_PAULO = "America/Sao_Paulo";
const FROM = Date.parse("2026-12-01T00:00:00.000Z");
const THREE_DAYS_LATER = Date.parse("2026-12-03T12:00:00.000Z");

const credited = (iso: string, profitCents: number | null) => ({ creditedAt: Date.parse(iso), profitCents });

describe("ProfitTimeline", () => {
    it("Should add up the profit of each bucket and give the empty buckets as zero", () => {
        const timeline = ProfitTimeline.of({ from: FROM, to: THREE_DAYS_LATER, timeZone: UTC }, [
            credited("2026-12-01T08:00:00.000Z", 150),
            credited("2026-12-01T20:00:00.000Z", -50),
            credited("2026-12-03T09:00:00.000Z", 300),
        ]);

        expect(timeline).toEqual({
            bucketSize: BucketSize.DAY,
            timeZone: UTC,
            buckets: [
                { bucket: "2026-12-01", profitCents: 100 },
                { bucket: "2026-12-02", profitCents: 0 },
                { bucket: "2026-12-03", profitCents: 300 },
            ],
        });
    });

    it("Should put a trade in the local day of the time zone", () => {
        const timeline = ProfitTimeline.of({ from: FROM, to: THREE_DAYS_LATER, timeZone: SAO_PAULO }, [
            credited("2026-12-02T01:00:00.000Z", 200),
        ]);

        expect(timeline.buckets).toEqual([
            { bucket: "2026-11-30", profitCents: 0 },
            { bucket: "2026-12-01", profitCents: 200 },
            { bucket: "2026-12-02", profitCents: 0 },
            { bucket: "2026-12-03", profitCents: 0 },
        ]);
    });

    it("Should leave out a trade without a known profit", () => {
        const timeline = ProfitTimeline.of({ from: FROM, to: THREE_DAYS_LATER, timeZone: UTC }, [
            credited("2026-12-02T08:00:00.000Z", null),
        ]);

        expect(timeline.buckets.map(({ profitCents }) => profitCents)).toEqual([0, 0, 0]);
    });

    it("Should give zero buckets for a period without credited trades", () => {
        const timeline = ProfitTimeline.of({ from: FROM, to: FROM, timeZone: UTC }, []);

        expect(timeline).toEqual({
            bucketSize: BucketSize.HOUR,
            timeZone: UTC,
            buckets: [{ bucket: "2026-12-01T00:00", profitCents: 0 }],
        });
    });
});
