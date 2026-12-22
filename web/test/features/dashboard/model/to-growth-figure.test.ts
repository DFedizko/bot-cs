import { describe, expect, it } from "bun:test";
import { toGrowthFigure } from "@/features/dashboard/model/to-growth-figure";

describe("toGrowthFigure", () => {
    it.each([
        [353_449, { text: "+35.34% a month", tone: "positive" }],
        [-12_000, { text: "-1.20% a month", tone: "negative" }],
    ] as const)("Should name a monthly growth of %d ppm with its tone", (ppm, figure) => {
        expect(toGrowthFigure(ppm)).toEqual(figure);
    });

    it("Should have no figure without a growth", () => {
        expect(toGrowthFigure(null)).toBeNull();
    });
});
