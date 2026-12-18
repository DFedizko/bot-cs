import { summarizeTradesSchema } from "@/contexts/trade-records/external/validation/summarize-trades.schema";
import { forecastCapitalSchema } from "@/contexts/trade-records/external/validation/forecast-capital.schema";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";

const NOW_ISO = "2026-12-18T12:00:00.000Z";
const NOW = Date.parse(NOW_ISO);
const FROM_ISO = "2026-12-01T00:00:00.000-03:00";
const PERIOD = { accountId: "303119", from: FROM_ISO, to: NOW_ISO, timeZone: "America/Sao_Paulo" };

const summarySchema = () => summarizeTradesSchema(new ClockFakeAdapter(NOW));

describe("Dashboard period fields", () => {
    it("Should turn the period into epoch milliseconds and keep its time zone", () => {
        expect(summarySchema().parse(PERIOD)).toEqual({
            accountId: 303119,
            from: Date.parse(FROM_ISO),
            to: NOW,
            timeZone: PERIOD.timeZone,
        });
    });

    it("Should accept a period that starts and ends at the same instant", () => {
        expect(summarySchema().safeParse({ ...PERIOD, from: NOW_ISO }).success).toBe(true);
    });

    it("Should reject a period that ends one millisecond in the future", () => {
        expect(summarySchema().safeParse({ ...PERIOD, to: "2026-12-18T12:00:00.001Z" }).success).toBe(false);
    });

    it("Should reject an instant without an offset", () => {
        expect(summarySchema().safeParse({ ...PERIOD, from: "2026-12-01" }).success).toBe(false);
    });

    it("Should turn the months asked for into a number", () => {
        const schema = forecastCapitalSchema(new ClockFakeAdapter(NOW));

        expect(schema.parse({ ...PERIOD, months: "24" }).months).toBe(24);
    });
});
