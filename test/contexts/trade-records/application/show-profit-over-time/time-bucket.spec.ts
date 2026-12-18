import { BucketSize, TimeBucket } from "@/contexts/trade-records/application/show-profit-over-time/time-bucket";

const DAY_MS = 86_400_000;
const ONE_MS = 1;
const FROM = Date.parse("2026-01-01T00:00:00.000Z");

const sizeFor = (lengthMs: number) => TimeBucket.forPeriod(FROM, FROM + lengthMs).getSize();

describe("TimeBucket", () => {
    describe("Picking the bucket size from the period's length", () => {
        it("Should group by hour up to 2 days", () => {
            expect(sizeFor(TimeBucket.HOURS_UP_TO_MS)).toBe(BucketSize.HOUR);
        });

        it("Should group by day just past 2 days", () => {
            expect(sizeFor(TimeBucket.HOURS_UP_TO_MS + ONE_MS)).toBe(BucketSize.DAY);
        });

        it("Should group by day up to about 3 months", () => {
            expect(sizeFor(TimeBucket.DAYS_UP_TO_MS)).toBe(BucketSize.DAY);
        });

        it("Should group by month just past about 3 months", () => {
            expect(sizeFor(TimeBucket.DAYS_UP_TO_MS + ONE_MS)).toBe(BucketSize.MONTH);
        });

        it("Should group by month up to 2 years", () => {
            expect(sizeFor(TimeBucket.MONTHS_UP_TO_MS)).toBe(BucketSize.MONTH);
        });

        it("Should group by year past 2 years", () => {
            expect(sizeFor(TimeBucket.MONTHS_UP_TO_MS + ONE_MS)).toBe(BucketSize.YEAR);
        });

        it("Should set the thresholds at 2 days, 92 days and 731 days", () => {
            expect([TimeBucket.HOURS_UP_TO_MS, TimeBucket.DAYS_UP_TO_MS, TimeBucket.MONTHS_UP_TO_MS]).toEqual([
                2 * DAY_MS,
                92 * DAY_MS,
                731 * DAY_MS,
            ]);
        });
    });

    describe("Naming the buckets", () => {
        const LOCAL = { year: 2026, month: 3, day: 9, hour: 7 };

        it.each([
            [BucketSize.HOUR, "2026-03-09T07:00"],
            [BucketSize.DAY, "2026-03-09"],
            [BucketSize.MONTH, "2026-03"],
            [BucketSize.YEAR, "2026"],
        ])("Should name a %s bucket by its local start", (size, label) => {
            expect(new TimeBucket(size).labelOf(LOCAL)).toBe(label);
        });
    });

    describe("Listing every bucket between two local times", () => {
        it("Should list the hours across midnight", () => {
            const first = { year: 2026, month: 12, day: 31, hour: 22 };
            const last = { year: 2027, month: 1, day: 1, hour: 1 };

            const labels = new TimeBucket(BucketSize.HOUR).labelsBetween(first, last);

            expect(labels).toEqual(["2026-12-31T22:00", "2026-12-31T23:00", "2027-01-01T00:00", "2027-01-01T01:00"]);
        });

        it("Should list the days across the end of February", () => {
            const first = { year: 2028, month: 2, day: 28, hour: 23 };
            const last = { year: 2028, month: 3, day: 1, hour: 0 };

            const labels = new TimeBucket(BucketSize.DAY).labelsBetween(first, last);

            expect(labels).toEqual(["2028-02-28", "2028-02-29", "2028-03-01"]);
        });

        it("Should list the months across a new year", () => {
            const first = { year: 2026, month: 11, day: 30, hour: 0 };
            const last = { year: 2027, month: 2, day: 1, hour: 0 };

            const labels = new TimeBucket(BucketSize.MONTH).labelsBetween(first, last);

            expect(labels).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
        });

        it("Should list the years", () => {
            const first = { year: 2023, month: 6, day: 1, hour: 0 };
            const last = { year: 2026, month: 1, day: 1, hour: 0 };

            const labels = new TimeBucket(BucketSize.YEAR).labelsBetween(first, last);

            expect(labels).toEqual(["2023", "2024", "2025", "2026"]);
        });
    });
});
