import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import type { CatalogRow } from "@/contexts/catalog/infrastructure/sources/catalog.source";
import { CatalogUnavailableError } from "@/contexts/catalog/application/search-catalog-items/catalog-unavailable.error";
import {
    CATALOG_CACHE,
    CATALOG_ITEM_WEARS_DAO,
    CATALOG_SOURCE,
} from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogRow, itemRow } from "../../__builders__/catalog-row.builder";

const asiimov = (wear: WearName, prefix = "") =>
    catalogRow({ marketHashName: `${prefix}AWP | Asiimov (${wear})`, wear, stattrak: prefix.length > 0 });

const FIELD_TESTED = asiimov(WearName.FIELD_TESTED);
const BATTLE_SCARRED = asiimov(WearName.BATTLE_SCARRED);
const WELL_WORN = asiimov(WearName.WELL_WORN);
const STATTRAK_FIELD_TESTED = asiimov(WearName.FIELD_TESTED, "StatTrak™ ");
const SOUVENIR_FIELD_TESTED = catalogRow({
    marketHashName: "Souvenir AWP | Asiimov (Field-Tested)",
    souvenir: true,
});
const OTHER_SKIN = catalogRow({ marketHashName: "AWP | Redline (Field-Tested)", skin: "Redline" });
const OTHER_WEAPON = catalogRow({ marketHashName: "M4A4 | Asiimov (Field-Tested)", weapon: "M4A4" });
const VANILLA = catalogRow({ marketHashName: "★ Karambit", weapon: "Karambit", skin: null, wear: null });
const UNKNOWN = "Not A Real Item";

const karambitFade = (wear: WearName, stattrak = false) =>
    catalogRow({
        marketHashName: `★ ${stattrak ? "StatTrak™ " : ""}Karambit | Fade (${wear})`,
        weapon: "Karambit",
        skin: "Fade",
        wear,
        stattrak,
    });

const FADE_FN = karambitFade(WearName.FACTORY_NEW);
const FADE_MW = karambitFade(WearName.MINIMAL_WEAR);
const STATTRAK_FADE_FN = karambitFade(WearName.FACTORY_NEW, true);
const FADES = [FADE_MW, STATTRAK_FADE_FN, FADE_FN];

const sourceGives = (container: Container, rows: CatalogRow[]) =>
    jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue(rows);

const wearsOf = async (container: Container, rows: CatalogRow[], marketHashName: string) => {
    sourceGives(container, rows);
    await container.get(CATALOG_CACHE).warmUp();
    const { items } = await container.get(CATALOG_ITEM_WEARS_DAO).listWearsOf(marketHashName);
    return items.map((item) => item.marketHashName);
};

let container: Container;

describe("CatalogItemsDaoMemoryCache as the catalog item wears", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should list every wear of the item's skin, from the best to the worst", async () => {
        const rows = [BATTLE_SCARRED, FIELD_TESTED, WELL_WORN];

        const found = await wearsOf(container, rows, FIELD_TESTED.marketHashName);

        expect(found).toEqual([FIELD_TESTED, WELL_WORN, BATTLE_SCARRED].map((row) => row.marketHashName));
    });

    it("Should list only the wears of the same StatTrak™ and Souvenir version", async () => {
        const rows = [FIELD_TESTED, WELL_WORN, STATTRAK_FIELD_TESTED, SOUVENIR_FIELD_TESTED];

        const found = await wearsOf(container, rows, WELL_WORN.marketHashName);

        expect(found).toEqual([FIELD_TESTED.marketHashName, WELL_WORN.marketHashName]);
    });

    it("Should list the StatTrak™ wears of a StatTrak™ item", async () => {
        const stattrakWellWorn = asiimov(WearName.WELL_WORN, "StatTrak™ ");
        const rows = [FIELD_TESTED, STATTRAK_FIELD_TESTED, stattrakWellWorn];

        const found = await wearsOf(container, rows, STATTRAK_FIELD_TESTED.marketHashName);

        expect(found).toEqual([STATTRAK_FIELD_TESTED.marketHashName, stattrakWellWorn.marketHashName]);
    });

    it("Should leave out other skins and other weapons", async () => {
        const rows = [FIELD_TESTED, OTHER_SKIN, OTHER_WEAPON];

        const found = await wearsOf(container, rows, FIELD_TESTED.marketHashName);

        expect(found).toEqual([FIELD_TESTED.marketHashName]);
    });

    it("Should list only the wears a skin exists in", async () => {
        const found = await wearsOf(container, FADES, FADE_MW.marketHashName);

        expect(found).toEqual([FADE_FN.marketHashName, FADE_MW.marketHashName]);
    });

    it("Should list a StatTrak™ version's own wears, not its normal version's", async () => {
        const found = await wearsOf(container, FADES, STATTRAK_FADE_FN.marketHashName);

        expect(found).toEqual([STATTRAK_FADE_FN.marketHashName]);
    });

    it("Should list only the item itself for a skin with a single wear", async () => {
        const found = await wearsOf(container, [STATTRAK_FADE_FN, VANILLA], STATTRAK_FADE_FN.marketHashName);

        expect(found).toEqual([STATTRAK_FADE_FN.marketHashName]);
    });

    it("Should list no wear for an item without wear", async () => {
        const found = await wearsOf(container, [VANILLA, FIELD_TESTED], VANILLA.marketHashName);

        expect(found).toEqual([]);
    });

    it("Should list no wear for an item that is not a skin, such as a sticker", async () => {
        const sticker = itemRow();

        const found = await wearsOf(
            container,
            [sticker, itemRow({ marketHashName: "Sticker | Crown" })],
            sticker.marketHashName,
        );

        expect(found).toEqual([]);
    });

    it("Should list no wear for a market name it doesn't know", async () => {
        const found = await wearsOf(container, [FIELD_TESTED], UNKNOWN);

        expect(found).toEqual([]);
    });

    it("Should give every detail of each wear", async () => {
        sourceGives(container, [FIELD_TESTED]);
        await container.get(CATALOG_CACHE).warmUp();

        const found = await container.get(CATALOG_ITEM_WEARS_DAO).listWearsOf(FIELD_TESTED.marketHashName);

        expect(found).toEqual({ items: [FIELD_TESTED] });
    });

    it("Should refuse to answer before the catalog is loaded", async () => {
        sourceGives(container, [FIELD_TESTED]);

        const listing = container.get(CATALOG_ITEM_WEARS_DAO).listWearsOf(FIELD_TESTED.marketHashName);

        await expect(listing).rejects.toBeInstanceOf(CatalogUnavailableError);
    });

    it("Should list the wears of the rows of the load that succeeded after a failed one", async () => {
        jest.spyOn(container.get(CATALOG_SOURCE), "load")
            .mockRejectedValueOnce(new Error("The catalog source is down"))
            .mockResolvedValueOnce([FIELD_TESTED, WELL_WORN]);
        await container.get(CATALOG_CACHE).warmUp();
        await container.get(CATALOG_CACHE).warmUp();

        const { items } = await container.get(CATALOG_ITEM_WEARS_DAO).listWearsOf(WELL_WORN.marketHashName);

        expect(items.map((item) => item.marketHashName)).toEqual(
            [FIELD_TESTED, WELL_WORN].map((row) => row.marketHashName),
        );
    });

    it("Should start loading the catalog when asked before it is loaded", async () => {
        const loadSpy = sourceGives(container, [FIELD_TESTED]);

        await container
            .get(CATALOG_ITEM_WEARS_DAO)
            .listWearsOf(FIELD_TESTED.marketHashName)
            .catch(() => undefined);

        expect(loadSpy).toHaveBeenCalledTimes(1);
    });
});
