import { describe, expect, it } from "bun:test";
import { createMockCatalog } from "@/shared/adapters/mock-bot-api/create-mock-catalog";
import { searchMockCatalog } from "@/shared/adapters/mock-bot-api/search-mock-catalog";

const VANILLA_KARAMBIT = "★ Karambit";
const DOPPLER_FN = "★ Karambit | Doppler (Factory New)";
const FIRST_PAGE = "1";
const SECOND_PAGE = "2";
const SMALL_PAGE_SIZE = "3";
const PAGE_OF_THREE = 3;

const search = (text: string, page?: string, pageSize?: string) =>
    searchMockCatalog(createMockCatalog(), { q: text, page, pageSize });

const namesFor = (text: string, page?: string, pageSize?: string) =>
    search(text, page, pageSize).items.map(({ marketHashName }) => marketHashName);

describe("searchMockCatalog", () => {
    it("Should find the items holding every word, ignoring case and bars", () => {
        expect(namesFor("KARAMBIT ruby factory")).toEqual([
            `${DOPPLER_FN} - Ruby`,
            "★ StatTrak™ Karambit | Doppler (Factory New) - Ruby",
        ]);
    });

    it("Should leave out the plain name of a Doppler, as the bot does", () => {
        expect(namesFor("karambit doppler")).not.toContain(DOPPLER_FN);
    });

    it("Should list the names that start with the text first", () => {
        expect(namesFor("★ karambit").at(0)).toBe(VANILLA_KARAMBIT);
    });

    it("Should answer a page of the asked size", () => {
        expect(namesFor("awp", FIRST_PAGE, SMALL_PAGE_SIZE)).toHaveLength(PAGE_OF_THREE);
    });

    it("Should answer the next page right after the first, in the same order", () => {
        const firstTwoPages = [
            ...namesFor("awp", FIRST_PAGE, SMALL_PAGE_SIZE),
            ...namesFor("awp", SECOND_PAGE, SMALL_PAGE_SIZE),
        ];

        expect(firstTwoPages).toEqual(namesFor("awp").slice(0, PAGE_OF_THREE * 2));
    });

    it("Should tell the page, its size and how many items match", () => {
        const { page, pageSize, total } = search("awp", SECOND_PAGE, SMALL_PAGE_SIZE);

        expect({ page, pageSize, total }).toEqual({
            page: Number(SECOND_PAGE),
            pageSize: Number(SMALL_PAGE_SIZE),
            total: createMockCatalog().filter(({ weapon }) => weapon === "AWP").length,
        });
    });

    it("Should answer the first page of twenty items by default", () => {
        const { page, pageSize } = search("awp");

        expect({ page, pageSize }).toEqual({ page: 1, pageSize: 20 });
    });

    it("Should find nothing for a word no item holds", () => {
        expect(namesFor("karambti dopler")).toEqual([]);
    });
});
