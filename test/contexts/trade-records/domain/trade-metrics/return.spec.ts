import { Profit } from "@/contexts/trade-records/domain/trade-metrics/profit";
import { Return } from "@/contexts/trade-records/domain/trade-metrics/return";
import { FreeItemError } from "@/contexts/trade-records/domain/trade-metrics/errors/free-item.error";

const profitOf = (costCents: number, revenueCents: number) => Profit.of({ costCents, revenueCents, final: true });

describe("Return", () => {
    it("Should be the profit divided by the purchase cost", () => {
        expect(Return.of(profitOf(1000, 1150), 1000).getRatio()).toBe(0.15);
    });

    it("Should give itself in basis points", () => {
        expect(Return.of(profitOf(1000, 1150), 1000).toBasisPoints()).toBe(1500);
    });

    it("Should round basis points to the nearest one", () => {
        expect(Return.of(profitOf(3000, 3001), 3000).toBasisPoints()).toBe(3);
    });

    it("Should refuse an item that cost nothing", () => {
        expect(() => Return.of(profitOf(0, 100), 0)).toThrow(FreeItemError);
    });
});
