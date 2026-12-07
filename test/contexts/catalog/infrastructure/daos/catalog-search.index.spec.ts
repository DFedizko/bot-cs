import type { CatalogRow } from "@/contexts/catalog/infrastructure/sources/catalog.source";
import { CatalogSearchIndex } from "@/contexts/catalog/infrastructure/daos/catalog-search.index";
import { namedRows } from "../../__builders__/catalog-row.builder";

const ASIIMOV = "AWP | Asiimov (Field-Tested)";
const STATTRAK_ASIIMOV = "StatTrak™ AWP | Asiimov (Field-Tested)";
const DRAGON_LORE = "AWP | Dragon Lore (Factory New)";
const M4_ASIIMOV = "M4A4 | Asiimov (Field-Tested)";
const OLDEST_TEXT = "awp";
const SEARCHES_OF_ONE_TEXT = 1;

const namesOf = (rows: readonly CatalogRow[]) => rows.map(({ marketHashName }) => marketHashName);
const otherTexts = (count: number) => Array.from({ length: count }, (_, position) => `text ${position}`);
const indexOf = () => new CatalogSearchIndex(namedRows(M4_ASIIMOV, STATTRAK_ASIIMOV, DRAGON_LORE, ASIIMOV));

describe("CatalogSearchIndex", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("Should give the rows holding every word, those starting with the text first, each alphabetical", () => {
        const index = indexOf();

        const found = index.matchesOf("AWP | asiimov");

        expect(namesOf(found)).toEqual([ASIIMOV, STATTRAK_ASIIMOV]);
    });

    it("Should give nothing for a text without words", () => {
        const index = indexOf();

        const found = index.matchesOf(" | ( ) ");

        expect(found).toEqual([]);
    });

    it("Should normalize the market names once, when it is built, not on each search", () => {
        const index = indexOf();
        const lowerCaseSpy = jest.spyOn(String.prototype, "toLowerCase");

        index.matchesOf("asiimov");

        expect(lowerCaseSpy).toHaveBeenCalledTimes(SEARCHES_OF_ONE_TEXT);
    });

    it("Should give the same sorted matches again for a recent text, without a new scan", () => {
        const index = indexOf();
        const first = index.matchesOf("asiimov");

        const again = index.matchesOf("ASIIMOV ");

        expect(again).toBe(first);
    });

    it("Should scan again a text searched before the last few", () => {
        const index = indexOf();
        const first = index.matchesOf(OLDEST_TEXT);
        otherTexts(CatalogSearchIndex.RECENT_TEXTS_KEPT).forEach((text) => index.matchesOf(text));

        const again = index.matchesOf(OLDEST_TEXT);

        expect(again).not.toBe(first);
    });

    it("Should keep a recent text that is searched again", () => {
        const index = indexOf();
        const first = index.matchesOf(OLDEST_TEXT);
        otherTexts(CatalogSearchIndex.RECENT_TEXTS_KEPT).forEach((text) => {
            index.matchesOf(text);
            index.matchesOf(OLDEST_TEXT);
        });

        const again = index.matchesOf(OLDEST_TEXT);

        expect(again).toBe(first);
    });
});
