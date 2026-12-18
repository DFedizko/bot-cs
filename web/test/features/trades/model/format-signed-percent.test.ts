import { describe, expect, it } from "bun:test";
import { formatSignedPercent } from "@/features/trades/model/format-signed-percent";

describe("formatSignedPercent", () => {
    it.each([
        [14.13, "+14.13%"],
        [-4.8412, "-4.84%"],
        [0, "0.00%"],
        [1234.5, "+1,234.50%"],
    ])("Should show %d as %s", (percent, text) => {
        expect(formatSignedPercent(percent)).toBe(text);
    });
});
