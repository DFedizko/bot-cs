import { TerminalLine } from "@/packages/external/logging/readable/terminal-line";

const NEARLY_FULL = "x".repeat(TerminalLine.MAX_COLUMNS - 6);
const GAP = "   ";
const HAS_COLORS = false;

describe("TerminalLine", () => {
    it("Should know that it cut a text short", () => {
        const line = new TerminalLine(HAS_COLORS).add("x".repeat(TerminalLine.MAX_COLUMNS * 2));

        expect(line.cutTexts()).toHaveLength(1);
    });

    it("Should know that a text had no room at all", () => {
        const line = new TerminalLine(HAS_COLORS).add(NEARLY_FULL).add("the message", "plain", GAP);

        expect(line.cutTexts()).toHaveLength(1);
    });

    it("Should not count a missing extra as a cut", () => {
        const line = new TerminalLine(HAS_COLORS).add(NEARLY_FULL).addExtra("extra field", GAP);

        expect([line.cutTexts().length, line.skippedExtras()]).toEqual([0, "extra field"]);
    });

    it("Should say that something is missing every time it is read", () => {
        const line = new TerminalLine(HAS_COLORS).add("BID PLACED").addExtra(NEARLY_FULL, GAP);

        const texts = [line.toString(), line.toString()];

        expect(texts).toEqual(["BID PLACED …", "BID PLACED …"]);
    });

    it("Should still show the shorter extras after one that doesn't fit", () => {
        const line = new TerminalLine(HAS_COLORS).add("BID PLACED").addExtra(NEARLY_FULL, GAP).addExtra("max 1", GAP);

        const text = line.toString();

        expect(text).toBe("BID PLACED   max 1 …");
    });
});
