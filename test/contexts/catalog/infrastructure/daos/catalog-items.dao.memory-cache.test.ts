import { logged } from "@/__builders__/logged.builder";
import { CATALOG_LOG_EVENTS } from "@/contexts/catalog/infrastructure/catalog.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { CatalogRow } from "@/contexts/catalog/infrastructure/sources/catalog.source";
import { CatalogUnavailableError } from "@/contexts/catalog/application/search-catalog-items/catalog-unavailable.error";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Pagination } from "@/packages/building-blocks/pagination";
import { CATALOG_CACHE, CATALOG_ITEMS_DAO, CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogRow, dopplerRow, itemRow, namedRows, plainDopplerRow } from "../../__builders__/catalog-row.builder";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";

const ASIIMOV = "AWP | Asiimov (Field-Tested)";
const STATTRAK_ASIIMOV = "StatTrak™ AWP | Asiimov (Field-Tested)";
const ASIIMOV_WELL_WORN = "AWP | Asiimov (Well-Worn)";
const DRAGON_LORE = "AWP | Dragon Lore (Factory New)";
const REDLINE = "AK-47 | Redline (Field-Tested)";
const KARAMBIT = "★ Karambit";
const FIRST_PAGE_OF_DEFAULT_SIZE: Pagination = { page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE };
const SOURCE_DOWN = new Error("The catalog source is down");
const ASIIMOV_SEARCH = { text: "asiimov" };
const RUBY = dopplerRow(DopplerPhase.RUBY);
const PHASE_TWO = dopplerRow(DopplerPhase.PHASE_2);
const DOPPLERS = [plainDopplerRow(), RUBY, PHASE_TWO];
const pageOf = (items: CatalogRow[]) => ({ items, page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE, total: items.length });

const sourceGives = (container: Container, rows: CatalogRow[]) =>
    jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue(rows);

const warmedWith = async (container: Container, rows: CatalogRow[]) => {
    sourceGives(container, rows);
    await container.get(CATALOG_CACHE).warmUp();
    return container.get(CATALOG_ITEMS_DAO);
};

const searchNames = async (
    container: Container,
    rows: CatalogRow[],
    text: string,
    pagination = FIRST_PAGE_OF_DEFAULT_SIZE,
) => {
    const { items } = await (await warmedWith(container, rows)).search({ text }, pagination);
    return items.map(({ marketHashName }) => marketHashName);
};

let container: Container;

describe("CatalogItemsDaoMemoryCache", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("Doppler phases", () => {
        it.each([
            ["karambit ruby", RUBY],
            ["doppler phase 2", PHASE_TWO],
        ])("Should find a phase by %p", async (text, row) => {
            const found = await searchNames(container, DOPPLERS, text);

            expect(found).toEqual([row.marketHashName]);
        });

        it("Should not offer the plain name, which never matches an auction", async () => {
            const found = await searchNames(container, DOPPLERS, "karambit doppler");

            expect(found).toEqual([PHASE_TWO.marketHashName, RUBY.marketHashName]);
        });
    });

    describe("matching", () => {
        it("Should find the items whose market name holds every word of the text", async () => {
            const found = await searchNames(container, namedRows(ASIIMOV, DRAGON_LORE, REDLINE), "awp asii");

            expect(found).toEqual([ASIIMOV]);
        });

        it("Should find items of every type by the same rule, such as stickers, cases and agents", async () => {
            const rows = [
                itemRow({ marketHashName: "Sticker | Crown (Foil)" }),
                itemRow({ marketHashName: "Kilowatt Case", type: ItemType.CASE }),
                itemRow({ marketHashName: "Crown Foil Agent | SWAT", type: ItemType.AGENT }),
                ...namedRows(ASIIMOV),
            ];

            const found = await searchNames(container, rows, "crown foil");

            expect(found).toEqual(["Crown Foil Agent | SWAT", "Sticker | Crown (Foil)"]);
        });

        it("Should ignore the case of the text and of the market name", async () => {
            const found = await searchNames(container, namedRows(ASIIMOV), "AwP AsIi");

            expect(found).toEqual([ASIIMOV]);
        });

        it("Should find the words in any order", async () => {
            const found = await searchNames(container, namedRows(ASIIMOV, DRAGON_LORE), "asiimov awp");

            expect(found).toEqual([ASIIMOV]);
        });

        it("Should ignore the bars and parentheses of the text and of the market name", async () => {
            const rows = namedRows(ASIIMOV, ASIIMOV_WELL_WORN);

            const found = await searchNames(container, rows, "awp | asiimov (field-tested)");

            expect(found).toEqual([ASIIMOV]);
        });

        it("Should find nothing when one word of the text is missing", async () => {
            const found = await searchNames(container, namedRows(ASIIMOV, REDLINE), "awp redline");

            expect(found).toEqual([]);
        });

        it("Should find nothing for a text made only of ignored symbols", async () => {
            const found = await searchNames(container, namedRows(ASIIMOV, REDLINE), "| ( )");

            expect(found).toEqual([]);
        });

        it("Should find names with symbols the text doesn't type", async () => {
            const found = await searchNames(container, namedRows(KARAMBIT, REDLINE), "karambit");

            expect(found).toEqual([KARAMBIT]);
        });
    });

    describe("ordering", () => {
        it("Should list the names that start with the text first, then the rest", async () => {
            const found = await searchNames(container, namedRows(STATTRAK_ASIIMOV, ASIIMOV), "awp asiimov");

            expect(found).toEqual([ASIIMOV, STATTRAK_ASIIMOV]);
        });

        it("Should list each group alphabetically", async () => {
            const rows = namedRows(DRAGON_LORE, STATTRAK_ASIIMOV, ASIIMOV_WELL_WORN, ASIIMOV);

            const found = await searchNames(container, rows, "awp");

            expect(found).toEqual([ASIIMOV, ASIIMOV_WELL_WORN, DRAGON_LORE, STATTRAK_ASIIMOV]);
        });
    });

    describe("items", () => {
        it("Should give every detail of the items it finds", async () => {
            const dao = await warmedWith(container, [catalogRow()]);

            const found = await dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE);

            expect(found).toEqual(pageOf([catalogRow()]));
        });

        it("Should give an item without skin or wear as nulls", async () => {
            const karambit = catalogRow({ marketHashName: KARAMBIT, weapon: "Karambit", skin: null, wear: null });
            const dao = await warmedWith(container, [karambit]);

            const found = await dao.search({ text: "karambit" }, FIRST_PAGE_OF_DEFAULT_SIZE);

            expect(found).toEqual(pageOf([karambit]));
        });

        it("Should give copies a caller can't use to change the catalog", async () => {
            const dao = await warmedWith(container, [catalogRow()]);
            const [first] = (await dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE)).items;
            Object.assign(first ?? {}, { weapon: "AK-47" });

            const found = await dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE);

            expect(found).toEqual(pageOf([catalogRow()]));
        });

        it("Should keep its own copy of the rows the source gave", async () => {
            const row = catalogRow();
            const dao = await warmedWith(container, [row]);
            Object.assign(row, { weapon: "AK-47" });

            const found = await dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE);

            expect(found).toEqual(pageOf([catalogRow()]));
        });

        it("Should search an empty catalog once it is loaded", async () => {
            const found = await searchNames(container, [], "asiimov");

            expect(found).toEqual([]);
        });
    });

    describe("caching", () => {
        it("Should refuse to search before the catalog is loaded", async () => {
            sourceGives(container, [catalogRow()]);

            const search = container.get(CATALOG_ITEMS_DAO).search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE);

            await expect(search).rejects.toThrow(CatalogUnavailableError);
        });

        it("Should start loading the catalog when searched before it is loaded", async () => {
            const loadSpy = sourceGives(container, [catalogRow()]);

            await container
                .get(CATALOG_ITEMS_DAO)
                .search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE)
                .catch(() => undefined);

            expect(loadSpy).toHaveBeenCalledTimes(1);
        });

        it("Should download the catalog once, whatever the number of searches", async () => {
            const dao = await warmedWith(container, [catalogRow()]);

            await Promise.all([
                dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE),
                dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE),
            ]);

            expect(container.get(CATALOG_SOURCE).load).toHaveBeenCalledTimes(1);
        });

        it("Should share one download between warm-ups made at the same time", async () => {
            const loadSpy = sourceGives(container, [catalogRow()]);
            const cache = container.get(CATALOG_CACHE);

            await Promise.all([cache.warmUp(), cache.warmUp()]);

            expect(loadSpy).toHaveBeenCalledTimes(1);
        });

        it("Should log how many items it loaded", async () => {
            await warmedWith(container, namedRows(ASIIMOV, REDLINE));

            expect(logged(container).entriesOf(CATALOG_LOG_EVENTS.LOADED)).toEqual([
                { level: "info", event: CATALOG_LOG_EVENTS.LOADED, fields: { items: 2 } },
            ]);
        });

        it("Should log a failed load instead of throwing", async () => {
            jest.spyOn(container.get(CATALOG_SOURCE), "load").mockRejectedValue(SOURCE_DOWN);

            await container.get(CATALOG_CACHE).warmUp();

            expect(logged(container).entriesOf(CATALOG_LOG_EVENTS.LOAD_FAILED)).toEqual([
                { level: "error", event: CATALOG_LOG_EVENTS.LOAD_FAILED, fields: {}, error: SOURCE_DOWN },
            ]);
        });

        it("Should stay unavailable after a failed load", async () => {
            jest.spyOn(container.get(CATALOG_SOURCE), "load").mockRejectedValue(SOURCE_DOWN);
            await container.get(CATALOG_CACHE).warmUp();

            const search = container.get(CATALOG_ITEMS_DAO).search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE);

            await expect(search).rejects.toThrow(CatalogUnavailableError);
        });

        it("Should load again on the next warm-up after a failed load", async () => {
            jest.spyOn(container.get(CATALOG_SOURCE), "load").mockRejectedValueOnce(SOURCE_DOWN);
            await container.get(CATALOG_CACHE).warmUp();

            const dao = await warmedWith(container, [catalogRow()]);

            expect(await dao.search(ASIIMOV_SEARCH, FIRST_PAGE_OF_DEFAULT_SIZE)).toEqual(pageOf([catalogRow()]));
        });
    });
});
