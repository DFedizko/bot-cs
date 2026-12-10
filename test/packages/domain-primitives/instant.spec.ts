import { Instant } from "@/packages/domain-primitives/instant";
import { InvalidInstantError } from "@/packages/error/invalid-instant.error";

const MOMENT_MS = Date.parse("2026-12-09T12:00:00.000Z");

describe("Instant", () => {
    it("Should hold the moment as milliseconds since the epoch", () => {
        const instant = new Instant(MOMENT_MS);

        expect(instant.getValue()).toBe(MOMENT_MS);
    });

    it("Should equal another instant of the same moment", () => {
        const instant = new Instant(MOMENT_MS);

        expect(instant.equals(new Instant(MOMENT_MS))).toBe(true);
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])("Should refuse %p as a moment", (milliseconds) => {
        expect(() => new Instant(milliseconds)).toThrow(InvalidInstantError);
    });

    it("Should be frozen", () => {
        expect(Object.isFrozen(new Instant(MOMENT_MS))).toBe(true);
    });
});
