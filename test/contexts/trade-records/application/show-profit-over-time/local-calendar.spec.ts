import { LocalCalendar } from "@/contexts/trade-records/application/show-profit-over-time/local-calendar";

const INSTANT = Date.parse("2026-12-01T02:30:00.000Z");

describe("LocalCalendar", () => {
    it("Should read an instant as the local time of the time zone", () => {
        expect(new LocalCalendar("America/Sao_Paulo").timeOf(INSTANT)).toEqual({
            year: 2026,
            month: 11,
            day: 30,
            hour: 23,
        });
    });

    it("Should read midnight as hour 0", () => {
        expect(new LocalCalendar("UTC").timeOf(Date.parse("2026-12-01T00:00:00.000Z")).hour).toBe(0);
    });

    it("Should follow a time zone ahead of UTC by a fraction of an hour", () => {
        expect(new LocalCalendar("Asia/Kolkata").timeOf(INSTANT)).toEqual({ year: 2026, month: 12, day: 1, hour: 8 });
    });
});
