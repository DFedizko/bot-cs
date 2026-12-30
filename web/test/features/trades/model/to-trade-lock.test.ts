import { describe, expect, it } from "bun:test";
import { toTradeLock } from "@/features/trades/model/to-trade-lock";
import { tradeRecordBuilder } from "../__builders__/trade-record.builder";

const ENDS_AT = "2026-12-27T13:10:05.000Z";
const NOW = Date.parse("2026-12-25T09:10:05.000Z");
const locked = tradeRecordBuilder({ status: "trade_locked", tradeLockEndsAt: ENDS_AT });

describe("toTradeLock", () => {
    it("Should show the time left and the exact local end, seconds included", () => {
        expect(toTradeLock(locked, NOW)).toEqual({
            timeLeft: "2d 4h left",
            endsOn: expect.stringMatching(/^Dec 27, 2026, 10:10:05\sAM$/),
        });
    });

    it.each([
        { when: "its end is unknown", record: { ...locked, tradeLockEndsAt: null }, now: NOW },
        { when: "it already ended", record: locked, now: Date.parse(ENDS_AT) },
        { when: "the item is no longer locked", record: { ...locked, status: "listed" as const }, now: NOW },
    ])("Should show nothing when $when", ({ record, now }) => {
        expect(toTradeLock(record, now)).toBeNull();
    });
});
