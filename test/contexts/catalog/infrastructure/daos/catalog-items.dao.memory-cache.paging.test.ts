import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Pagination } from "@/packages/building-blocks/pagination";
import type { CatalogRow } from "@/contexts/catalog/infrastructure/sources/catalog.source";
import { CATALOG_CACHE, CATALOG_ITEMS_DAO, CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import { namedRows } from "../../__builders__/catalog-row.builder";

const ASIIMOV = "AWP | Asiimov (Field-Tested)";
const STATTRAK_ASIIMOV = "StatTrak™ AWP | Asiimov (Field-Tested)";
const ASIIMOV_WELL_WORN = "AWP | Asiimov (Well-Worn)";
const DRAGON_LORE = "AWP | Dragon Lore (Factory New)";
const FIRST_PAGE_OF_DEFAULT_SIZE: Pagination = { page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE };
const PAGES_OF_TWO = 2;
const SECOND_PAGE = 2;
const THIRD_PAGE = 3;
const RECENT_TEXTS = ["asiimov", "dragon", "well", "stattrak", "lore", "field", "factory", "worn"];
const OLDEST_TEXT = "awp";

const warmedWith = async (container: Container, rows: CatalogRow[]) => {
    jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue(rows);
    await container.get(CATALOG_CACHE).warmUp();
    return container.get(CATALOG_ITEMS_DAO);
};

const searchNames = async (container: Container, rows: CatalogRow[], text: string, pagination: Pagination) => {
    const { items } = await (await warmedWith(container, rows)).search({ text }, pagination);
    return items.map(({ marketHashName }) => marketHashName);
};

let container: Container;

describe("CatalogItemsDaoMemoryCache paging the search", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    const awpRows = () => namedRows(DRAGON_LORE, STATTRAK_ASIIMOV, ASIIMOV_WELL_WORN, ASIIMOV);

    it("Should give the first page of the sorted matches", async () => {
        const pagination = { page: FIRST_PAGE, pageSize: PAGES_OF_TWO };

        const found = await searchNames(container, awpRows(), "awp", pagination);

        expect(found).toEqual([ASIIMOV, ASIIMOV_WELL_WORN]);
    });

    it("Should give a later page right after the one before it", async () => {
        const pagination = { page: SECOND_PAGE, pageSize: PAGES_OF_TWO };

        const found = await searchNames(container, awpRows(), "awp", pagination);

        expect(found).toEqual([DRAGON_LORE, STATTRAK_ASIIMOV]);
    });

    it("Should give an empty page past the last match", async () => {
        const pagination = { page: THIRD_PAGE, pageSize: PAGES_OF_TWO };

        const found = await searchNames(container, awpRows(), "awp", pagination);

        expect(found).toEqual([]);
    });

    it("Should tell the page read and the number of matches on every page", async () => {
        const dao = await warmedWith(container, awpRows());
        const pagination = { page: SECOND_PAGE, pageSize: PAGES_OF_TWO };

        const { page, pageSize, total } = await dao.search({ text: "awp" }, pagination);

        expect({ page, pageSize, total }).toEqual({ ...pagination, total: 4 });
    });

    it("Should keep the same order across the pages of one text", async () => {
        const dao = await warmedWith(container, awpRows());
        const pages = [FIRST_PAGE, SECOND_PAGE].map((page) => ({ page, pageSize: PAGES_OF_TWO }));

        const found = await Promise.all(pages.map((pagination) => dao.search({ text: "awp" }, pagination)));

        expect(found.flatMap(({ items }) => items.map(({ marketHashName }) => marketHashName))).toEqual([
            ASIIMOV,
            ASIIMOV_WELL_WORN,
            DRAGON_LORE,
            STATTRAK_ASIIMOV,
        ]);
    });

    it("Should give the same matches for texts that differ only in case, spaces and symbols", async () => {
        const dao = await warmedWith(container, awpRows());

        const first = await dao.search({ text: "AWP  asiimov" }, FIRST_PAGE_OF_DEFAULT_SIZE);
        const second = await dao.search({ text: "awp | asiimov" }, FIRST_PAGE_OF_DEFAULT_SIZE);

        expect(second).toEqual(first);
    });

    it("Should answer a different text right after another one", async () => {
        const dao = await warmedWith(container, awpRows());
        await dao.search({ text: "asiimov" }, FIRST_PAGE_OF_DEFAULT_SIZE);

        const { items } = await dao.search({ text: "dragon" }, FIRST_PAGE_OF_DEFAULT_SIZE);

        expect(items.map(({ marketHashName }) => marketHashName)).toEqual([DRAGON_LORE]);
    });

    describe("recent texts", () => {
        const comparisons = () => jest.spyOn(String.prototype, "localeCompare");

        it("Should answer another page of a recent text without sorting the catalog again", async () => {
            const dao = await warmedWith(container, awpRows());
            await dao.search({ text: "awp" }, { page: FIRST_PAGE, pageSize: PAGES_OF_TWO });
            const compareSpy = comparisons();

            await dao.search({ text: "AWP" }, { page: SECOND_PAGE, pageSize: PAGES_OF_TWO });

            expect(compareSpy).not.toHaveBeenCalled();
        });

        it("Should sort again a text searched before the last few", async () => {
            const dao = await warmedWith(container, awpRows());
            await dao.search({ text: OLDEST_TEXT }, FIRST_PAGE_OF_DEFAULT_SIZE);
            await Promise.all(RECENT_TEXTS.map((text) => dao.search({ text }, FIRST_PAGE_OF_DEFAULT_SIZE)));
            const compareSpy = comparisons();

            await dao.search({ text: OLDEST_TEXT }, FIRST_PAGE_OF_DEFAULT_SIZE);

            expect(compareSpy).toHaveBeenCalled();
        });

        it("Should keep a recent text that is searched again", async () => {
            const dao = await warmedWith(container, awpRows());
            await dao.search({ text: OLDEST_TEXT }, FIRST_PAGE_OF_DEFAULT_SIZE);
            await Promise.all(
                RECENT_TEXTS.map((text) =>
                    Promise.all(
                        [text, OLDEST_TEXT].map((each) => dao.search({ text: each }, FIRST_PAGE_OF_DEFAULT_SIZE)),
                    ),
                ),
            );
            const compareSpy = comparisons();

            await dao.search({ text: OLDEST_TEXT }, FIRST_PAGE_OF_DEFAULT_SIZE);

            expect(compareSpy).not.toHaveBeenCalled();
        });
    });
});
