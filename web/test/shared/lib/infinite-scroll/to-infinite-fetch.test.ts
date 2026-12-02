import { describe, expect, it } from "bun:test";
import { toInfiniteFetch } from "@/shared/lib/infinite-scroll/to-infinite-fetch";

const PAGE_SIZE = 10;
const KEPT = { first: 3, last: 5 };

const fetchFor = (firstRow: number, lastRow: number) =>
    toInfiniteFetch({ rows: { first: firstRow, last: lastRow }, kept: KEPT, pageSize: PAGE_SIZE });

describe("toInfiniteFetch", () => {
    it("Should fetch nothing while the visible rows are on kept pages", () => {
        expect(fetchFor(25, 49)).toEqual({ kind: "none" });
    });

    it("Should fetch the next page when the rows reach past the last kept page", () => {
        expect(fetchFor(45, 52)).toEqual({ kind: "next" });
    });

    it("Should fetch the previous page when the rows reach before the first kept page", () => {
        expect(fetchFor(18, 24)).toEqual({ kind: "previous" });
    });

    it("Should jump to the first visible page when the rows are far after the kept pages", () => {
        expect(fetchFor(120, 126)).toEqual({ kind: "jump", page: 13 });
    });

    it("Should jump to the first visible page when the rows are far before the kept pages", () => {
        expect(fetchFor(0, 6)).toEqual({ kind: "jump", page: 1 });
    });

    it("Should start on the first visible page before any page is kept", () => {
        expect(toInfiniteFetch({ rows: { first: 0, last: 6 }, kept: null, pageSize: PAGE_SIZE })).toEqual({
            kind: "none",
        });
    });
});
