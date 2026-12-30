import { describe, expect, it } from "bun:test";
import { toTradeRow } from "@/features/trades/model/to-trade-row";
import type { TradeRecord } from "@/features/trades/model/trade-record";
import { tradeRecordBuilder } from "../__builders__/trade-record.builder";

const UNKNOWN_TRADE = tradeRecordBuilder({
    status: "listed",
    origin: "unknown",
    wearFloat: null,
    costCents: null,
    aboveReferenceBps: null,
    saleCents: null,
    profitCents: null,
    returnBps: null,
    cycleTimeMs: null,
    dailyReturnPpm: null,
    boughtAt: null,
    soldAt: null,
    catalog: null,
});

const NOW = Date.parse("2026-12-10T12:00:00.000Z");

const rowOf = (record: TradeRecord) => toTradeRow(record, NOW);

describe("toTradeRow", () => {
    it("Should describe a credited trade with its labels, amounts, returns and tones", () => {
        expect(rowOf(tradeRecordBuilder())).toMatchObject({
            status: "Credited",
            origin: "Bot",
            name: "AWP | Asiimov (Field-Tested)",
            rarityName: "Covert",
            tone: "covert",
            wearFloat: "0.266",
            cost: { text: "92.00", coin: true },
            aboveReference: "-3.73%",
            sale: { text: "105.00", coin: true },
            profit: { value: { text: "+13.00", coin: true }, tone: "positive" },
            return: { text: "+14.13%", tone: "positive" },
            dailyReturn: { text: "+1.48%", tone: "positive" },
            cycleTime: "9d 4h",
        });
    });

    it("Should give a Doppler its phase", () => {
        expect(rowOf(tradeRecordBuilder({ phase: "Phase 2" })).phase).toBe("Phase 2");
    });

    it("Should give a losing trade negative tones", () => {
        const row = rowOf(tradeRecordBuilder({ profitCents: -150, returnBps: -484, dailyReturnPpm: -4126 }));

        expect([row.profit?.tone, row.return?.tone, row.dailyReturn?.tone]).toEqual([
            "negative",
            "negative",
            "negative",
        ]);
    });

    it.each([
        [-600, "-6.00%"],
        [842, "+8.42%"],
        [0, "0.00%"],
    ] as const)(
        "Should take a purchase %p basis points above the reference price as %p",
        (aboveReferenceBps, shown) => {
            expect(rowOf(tradeRecordBuilder({ aboveReferenceBps })).aboveReference).toBe(shown);
        },
    );

    it.each([
        [0.07, "0.07"],
        [0.189, "0.189"],
        [0.015625953674316406, "0.015626"],
        [0.0000014, "0.000001"],
    ])("Should show the float %p with at most 6 decimals, adding no zeros", (wearFloat, shown) => {
        expect(rowOf(tradeRecordBuilder({ wearFloat })).wearFloat).toBe(shown);
    });

    it("Should leave every value it doesn't know empty", () => {
        expect(rowOf(UNKNOWN_TRADE)).toMatchObject({
            wearFloat: null,
            cost: null,
            aboveReference: null,
            sale: null,
            profit: null,
            return: null,
            dailyReturn: null,
            cycleTime: null,
            boughtOn: null,
            soldOn: null,
            tradeLock: null,
            imageUrl: null,
            rarityName: null,
            tone: null,
        });
    });

    it("Should show the dates in the local calendar", () => {
        const row = rowOf(tradeRecordBuilder());

        expect([row.boughtOn, row.soldOn]).toEqual(["Dec 1, 2026", "Dec 6, 2026"]);
    });
});
