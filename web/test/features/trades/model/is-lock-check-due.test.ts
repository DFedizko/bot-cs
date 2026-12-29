import { describe, expect, it } from "bun:test";
import { isLockCheckDue } from "@/features/trades/model/is-lock-check-due";
import { tradeRecordBuilder } from "../__builders__/trade-record.builder";

const ENDS_AT = Date.parse("2026-12-27T13:10:00.000Z");
const SECOND = 1_000;
const locked = tradeRecordBuilder({ status: "trade_locked", tradeLockEndsAt: new Date(ENDS_AT).toISOString() });
const checksIn = (record: typeof locked, from: number, until: number) =>
    isLockCheckDue([record], ENDS_AT + from * SECOND, ENDS_AT + until * SECOND);

describe("isLockCheckDue", () => {
    it.each([
        { from: 4, until: 5, moment: "a few seconds after the end" },
        { from: 29, until: 30, moment: "half a minute after" },
        { from: 119, until: 120, moment: "two minutes after" },
    ])("Should be due $moment", ({ from, until }) => {
        expect(checksIn(locked, from, until)).toBeTrue();
    });

    it.each([
        { from: -100, until: 4, moment: "before the end" },
        { from: 5, until: 29, moment: "right after a check" },
        { from: 120, until: 100_000, moment: "ever again after the last one" },
    ])("Should not be due $moment", ({ from, until }) => {
        expect(checksIn(locked, from, until)).toBeFalse();
    });

    it("Should never be due for an item no longer locked", () => {
        expect(checksIn({ ...locked, status: "tradable" }, 0, 1_000)).toBeFalse();
    });
});
