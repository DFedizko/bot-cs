import { describe, expect, it } from "bun:test";
import { toNearbyRows } from "@/shared/lib/infinite-scroll/to-nearby-rows";

const OVERSCAN = 4;
const COUNT = 130;

describe("toNearbyRows", () => {
    it("Should widen the visible rows by the overscan on both sides", () => {
        expect(toNearbyRows({ startIndex: 40, endIndex: 45 }, OVERSCAN, COUNT)).toEqual({ first: 36, last: 49 });
    });

    it("Should stop at the first row", () => {
        expect(toNearbyRows({ startIndex: 1, endIndex: 6 }, OVERSCAN, COUNT).first).toBe(0);
    });

    it("Should stop at the last row", () => {
        expect(toNearbyRows({ startIndex: 124, endIndex: 129 }, OVERSCAN, COUNT).last).toBe(129);
    });
});
