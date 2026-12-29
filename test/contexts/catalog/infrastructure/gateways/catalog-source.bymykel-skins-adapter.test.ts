import { logged } from "@/__builders__/logged.builder";
import { CATALOG_LOG_EVENTS } from "@/contexts/catalog/infrastructure/catalog.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { BYMYKEL_CATALOG_HTTP, CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import { ByMykelCatalogHttpFakeAdapter } from "../../external/http/bymykel/bymykel-catalog.http.fake-adapter";
import { awpAsiimovFieldTested, byMykelSkin } from "../../external/http/bymykel/__mocks__/bymykel-skin.mock";
import {
    akCraneFlight,
    akFirstClass,
    akOlivePolycam,
    akUncharted,
    handWrapsSpruceDdpat,
    karambitDopplerBlackPearl,
    m4a4Howl,
    skinsNotGrouped,
    souvenirAugSurveillance,
    stattrakAwpAsiimov,
    vanillaKarambit,
} from "../../external/http/bymykel/__mocks__/skins-not-grouped.mock";

const WITHOUT_MARKET_NAME = { ...byMykelSkin(), market_hash_name: undefined };
const UNKNOWN_RARITY = byMykelSkin({ rarity: { id: "rarity_unknown", name: "Unknown", color: "#000" } } as never);
const BLANK_MARKET_NAME = byMykelSkin({ market_hash_name: "   " });
const IMAGE_NOT_URL = byMykelSkin({ image: "not a url" });
const BROKEN_ENTRIES = [WITHOUT_MARKET_NAME, UNKNOWN_RARITY, BLANK_MARKET_NAME, IMAGE_NOT_URL, null];

const PHASED_SKINS = 1;
const SKIN_NAMES = skinsNotGrouped().length + PHASED_SKINS;
const UNKNOWN_PHASE = { ...karambitDopplerBlackPearl, phase: "Phase 9" };

const sourceServes = (container: Container, skins: readonly unknown[]) =>
    container
        .rebind(BYMYKEL_CATALOG_HTTP)
        .toConstantValue(ByMykelCatalogHttpFakeAdapter.only({ getSkinsNotGrouped: skins }));

const loadedItem = async (container: Container, marketHashName: string) => {
    const rows = await container.get(CATALOG_SOURCE).load();
    return rows.find((row) => row.marketHashName === marketHashName);
};

let container: Container;

describe("CatalogSourceByMykelSkinsAdapter", () => {
    beforeEach(() => {
        container = testContainer();
        sourceServes(container, skinsNotGrouped());
    });

    it("Should give one row per name of the skins the source lists", async () => {
        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows).toHaveLength(SKIN_NAMES);
    });

    it("Should trim the market name", async () => {
        sourceServes(container, [byMykelSkin({ market_hash_name: " AWP | Asiimov (Field-Tested) " })]);

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map(({ marketHashName }) => marketHashName)).toEqual(["AWP | Asiimov (Field-Tested)"]);
    });

    it("Should map a skin to a row", async () => {
        const item = await loadedItem(container, awpAsiimovFieldTested.market_hash_name);

        expect(item).toEqual({
            type: ItemType.SKIN,
            marketHashName: "AWP | Asiimov (Field-Tested)",
            name: "AWP | Asiimov (Field-Tested)",
            rarity: Rarity.COVERT,
            imageUrl: awpAsiimovFieldTested.image,
            weapon: "AWP",
            skin: "Asiimov",
            wear: WearName.FIELD_TESTED,
            stattrak: false,
            souvenir: false,
            phase: null,
        });
    });

    it("Should keep the name the source displays when it differs from the market name", async () => {
        sourceServes(container, [byMykelSkin({ name: "AWP | Asiimov (Field Tested)" })]);

        const item = await loadedItem(container, awpAsiimovFieldTested.market_hash_name);

        expect(item?.name).toBe("AWP | Asiimov (Field Tested)");
    });

    it.each([
        [souvenirAugSurveillance, Rarity.CONSUMER_GRADE],
        [akOlivePolycam, Rarity.INDUSTRIAL_GRADE],
        [akUncharted, Rarity.MIL_SPEC_GRADE],
        [akFirstClass, Rarity.RESTRICTED],
        [akCraneFlight, Rarity.CLASSIFIED],
        [awpAsiimovFieldTested, Rarity.COVERT],
        [handWrapsSpruceDdpat, Rarity.EXTRAORDINARY],
        [m4a4Howl, Rarity.CONTRABAND],
    ])("Should map the rarity of $rarity.name to the CS2 rarity", async (skin, rarity) => {
        const item = await loadedItem(container, skin.market_hash_name);

        expect(item?.rarity).toBe(rarity);
    });

    it("Should map a skin without pattern or wear, such as a vanilla knife, to nulls", async () => {
        const item = await loadedItem(container, vanillaKarambit.market_hash_name);

        expect(item).toMatchObject({ weapon: "Karambit", skin: null, wear: null, souvenir: false });
    });

    it("Should map a StatTrak skin", async () => {
        const item = await loadedItem(container, stattrakAwpAsiimov.market_hash_name);

        expect(item).toMatchObject({ stattrak: true, souvenir: false });
    });

    it("Should map a Souvenir skin", async () => {
        const item = await loadedItem(container, souvenirAugSurveillance.market_hash_name);

        expect(item).toMatchObject({ stattrak: false, souvenir: true });
    });

    it.each(Object.values(DopplerPhase))(
        "Should give the %s of a StatTrak knife its marketplace name",
        async (phase) => {
            const market_hash_name = "★ StatTrak™ Karambit | Doppler (Minimal Wear)";
            sourceServes(container, [{ ...karambitDopplerBlackPearl, market_hash_name, phase, stattrak: true }]);

            const item = await loadedItem(container, `${market_hash_name} - ${phase}`);

            expect(item).toMatchObject({ phase, weapon: "Karambit", skin: "Doppler", stattrak: true });
        },
    );

    it("Should reject a phase it doesn't know", async () => {
        sourceServes(container, [UNKNOWN_PHASE]);

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows).toEqual([]);
    });

    it("Should skip the entries the contract rejects", async () => {
        sourceServes(container, [...BROKEN_ENTRIES, ...skinsNotGrouped()]);

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows).toHaveLength(SKIN_NAMES);
    });

    it("Should count the rejected entries in one warning", async () => {
        sourceServes(container, [...BROKEN_ENTRIES, ...skinsNotGrouped()]);

        await container.get(CATALOG_SOURCE).load();

        expect(logged(container).entriesOf(CATALOG_LOG_EVENTS.ENTRIES_REJECTED)).toEqual([
            { level: "warn", event: CATALOG_LOG_EVENTS.ENTRIES_REJECTED, fields: { itemType: "Skin", rejected: 5 } },
        ]);
    });

    it("Should warn about nothing when every entry is valid", async () => {
        await container.get(CATALOG_SOURCE).load();

        expect(logged(container).entries).toEqual([]);
    });
});
