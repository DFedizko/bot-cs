import { describe, expect, it } from "bun:test";
import { toWantedItemsStatus } from "@/features/wanted-items/model/to-wanted-items-status";

const COUNTS = { all: 47, enabled: 41, disabled: 6 };
const ANSWERED = { isPending: false, isError: false, isPlaceholderData: false, total: 47, counts: COUNTS };

describe("toWantedItemsStatus", () => {
    it("Should fail when the query failed", () => {
        expect(toWantedItemsStatus({ ...ANSWERED, isError: true, counts: undefined })).toBe("error");
    });

    it("Should load until the counts are known", () => {
        expect(toWantedItemsStatus({ ...ANSWERED, isPending: true, counts: undefined })).toBe("loading");
    });

    it("Should be empty when the account wants nothing", () => {
        expect(toWantedItemsStatus({ ...ANSWERED, counts: { ...COUNTS, all: 0 } })).toBe("empty");
    });

    it("Should be ready with items", () => {
        expect(toWantedItemsStatus(ANSWERED)).toBe("ready");
    });

    it("Should be ready when nothing matches the filters", () => {
        expect(toWantedItemsStatus({ ...ANSWERED, total: 0 })).toBe("ready");
    });

    it("Should be ready with the last items while the next ones load", () => {
        expect(toWantedItemsStatus({ ...ANSWERED, isPlaceholderData: true })).toBe("ready");
    });

    it("Should load rather than repeat that nothing matched while the next items load", () => {
        expect(toWantedItemsStatus({ ...ANSWERED, isPlaceholderData: true, total: 0 })).toBe("loading");
    });
});
