import { describe, expect, it } from "bun:test";
import { toPaginationState } from "@/shared/lib/pagination/to-pagination-state";

const TOTAL = 47;
const PAGE_SIZE = 18;
const PAGE_SIZES = [18, 36, 72];

describe("toPaginationState", () => {
    it("Should describe the range the page shows", () => {
        const pagination = toPaginationState(TOTAL, { page: 3, pageSize: PAGE_SIZE }, PAGE_SIZES);

        expect(pagination).toMatchObject({ page: 3, pageCount: 3, from: 37, to: 47, total: TOTAL });
    });

    it("Should show an empty range when nothing matches", () => {
        const pagination = toPaginationState(0, { page: 1, pageSize: PAGE_SIZE }, PAGE_SIZES);

        expect(pagination).toMatchObject({ from: 0, to: 0, pageCount: 1 });
    });
});
