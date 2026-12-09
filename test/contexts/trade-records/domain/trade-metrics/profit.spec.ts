import { Profit } from "@/contexts/trade-records/domain/trade-metrics/profit";

describe("Profit", () => {
    it("Should be the revenue minus the purchase cost", () => {
        expect(Profit.of({ costCents: 1000, revenueCents: 1150, final: true }).getCents()).toBe(150);
    });

    it("Should be negative when the item sold below its cost", () => {
        expect(Profit.of({ costCents: 1000, revenueCents: 900, final: false }).getCents()).toBe(-100);
    });

    it("Should say whether it is final", () => {
        expect(Profit.of({ costCents: 1000, revenueCents: 1200, final: false }).isFinal()).toBe(false);
    });
});
