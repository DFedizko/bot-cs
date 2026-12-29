import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { CatalogRow } from "@/contexts/catalog/infrastructure/sources/catalog.source";
import { CatalogWearsIndex } from "@/contexts/catalog/infrastructure/daos/catalog-wears.index";
import { catalogRow, dopplerRow, itemRow, plainDopplerRow } from "../../__builders__/catalog-row.builder";

const STATTRAK = "StatTrak™ ";
const SOUVENIR = "Souvenir ";

const asiimov = (wear: WearName, prefix = "") =>
    catalogRow({
        marketHashName: `${prefix}AWP | Asiimov (${wear})`,
        wear,
        stattrak: prefix === STATTRAK,
        souvenir: prefix === SOUVENIR,
    });

const fade = (wear: WearName, prefix = "") =>
    catalogRow({
        marketHashName: `★ ${prefix}Karambit | Fade (${wear})`,
        weapon: "Karambit",
        skin: "Fade",
        wear,
        stattrak: prefix === STATTRAK,
    });

const FIELD_TESTED = asiimov(WearName.FIELD_TESTED);
const BATTLE_SCARRED = asiimov(WearName.BATTLE_SCARRED);
const FACTORY_NEW = asiimov(WearName.FACTORY_NEW);
const STATTRAK_FIELD_TESTED = asiimov(WearName.FIELD_TESTED, STATTRAK);
const STATTRAK_WELL_WORN = asiimov(WearName.WELL_WORN, STATTRAK);
const SOUVENIR_FIELD_TESTED = asiimov(WearName.FIELD_TESTED, SOUVENIR);
const FADE_FN = fade(WearName.FACTORY_NEW);
const FADE_MW = fade(WearName.MINIMAL_WEAR);
const STATTRAK_FADE_FN = fade(WearName.FACTORY_NEW, STATTRAK);
const VANILLA = catalogRow({ marketHashName: "★ Karambit", weapon: "Karambit", skin: null, wear: null });

const RUBY_FN = dopplerRow(DopplerPhase.RUBY);
const RUBY_MW = dopplerRow(DopplerPhase.RUBY, WearName.MINIMAL_WEAR);
const PHASE_ONE_FN = dopplerRow(DopplerPhase.PHASE_1);
const PHASE_ONE_MW = dopplerRow(DopplerPhase.PHASE_1, WearName.MINIMAL_WEAR);
const STATTRAK_RUBY_FN = dopplerRow(DopplerPhase.RUBY, WearName.FACTORY_NEW, true);
const DOPPLERS = [RUBY_MW, plainDopplerRow(), STATTRAK_RUBY_FN, PHASE_ONE_MW, RUBY_FN, PHASE_ONE_FN];

const namesOf = (rows: readonly CatalogRow[]) => rows.map(({ marketHashName }) => marketHashName);

describe("CatalogWearsIndex", () => {
    it("Should group the wears of a variant from the best to the worst", () => {
        const index = new CatalogWearsIndex([BATTLE_SCARRED, FIELD_TESTED, FACTORY_NEW]);

        const wears = index.wearsOf(BATTLE_SCARRED);

        expect(namesOf(wears)).toEqual(namesOf([FACTORY_NEW, FIELD_TESTED, BATTLE_SCARRED]));
    });

    it("Should keep the StatTrak™ wears apart from the normal ones", () => {
        const index = new CatalogWearsIndex([FIELD_TESTED, STATTRAK_WELL_WORN, STATTRAK_FIELD_TESTED]);

        const wears = index.wearsOf(STATTRAK_WELL_WORN);

        expect(namesOf(wears)).toEqual(namesOf([STATTRAK_FIELD_TESTED, STATTRAK_WELL_WORN]));
    });

    it("Should keep the Souvenir wears apart from the normal ones", () => {
        const index = new CatalogWearsIndex([FIELD_TESTED, SOUVENIR_FIELD_TESTED, FACTORY_NEW]);

        const wears = index.wearsOf(SOUVENIR_FIELD_TESTED);

        expect(namesOf(wears)).toEqual(namesOf([SOUVENIR_FIELD_TESTED]));
    });

    it("Should keep a ★ knife's StatTrak™ wears apart from its normal ones", () => {
        const index = new CatalogWearsIndex([FADE_MW, STATTRAK_FADE_FN, FADE_FN, VANILLA]);

        const wears = index.wearsOf(FADE_MW);

        expect(namesOf(wears)).toEqual(namesOf([FADE_FN, FADE_MW]));
    });

    it("Should keep other skins and other weapons apart", () => {
        const otherSkin = catalogRow({ marketHashName: "AWP | Redline (Field-Tested)", skin: "Redline" });
        const otherWeapon = catalogRow({ marketHashName: "M4A4 | Asiimov (Field-Tested)", weapon: "M4A4" });
        const index = new CatalogWearsIndex([FIELD_TESTED, otherSkin, otherWeapon]);

        const wears = index.wearsOf(FIELD_TESTED);

        expect(namesOf(wears)).toEqual(namesOf([FIELD_TESTED]));
    });

    it("Should keep the wears of one phase together, apart from the other phases", () => {
        const index = new CatalogWearsIndex(DOPPLERS);

        const wears = index.wearsOf(RUBY_MW);

        expect(namesOf(wears)).toEqual(namesOf([RUBY_FN, RUBY_MW]));
    });

    it.each([
        ["a phase", RUBY_FN],
        ["the plain name", DOPPLERS[1]],
    ])("Should give every phase in every wear of the same version for %s", (_case, item) => {
        const index = new CatalogWearsIndex(DOPPLERS);

        const phases = index.phasesOf(item);

        expect(namesOf(phases)).toEqual(namesOf([PHASE_ONE_FN, PHASE_ONE_MW, RUBY_FN, RUBY_MW]));
    });

    it("Should give only the StatTrak™ phases of a StatTrak™ item", () => {
        const index = new CatalogWearsIndex(DOPPLERS);

        const phases = index.phasesOf(STATTRAK_RUBY_FN);

        expect(namesOf(phases)).toEqual(namesOf([STATTRAK_RUBY_FN]));
    });

    it("Should give no phase for a finish without phases", () => {
        const index = new CatalogWearsIndex([FADE_FN, FADE_MW, ...DOPPLERS]);

        const phases = index.phasesOf(FADE_FN);

        expect(phases).toEqual([]);
    });

    it("Should give no wear for an item without wear", () => {
        const index = new CatalogWearsIndex([VANILLA, FADE_FN]);

        const wears = index.wearsOf(VANILLA);

        expect(wears).toEqual([]);
    });

    it("Should give no wear for an item that is not a skin", () => {
        const sticker = itemRow();
        const index = new CatalogWearsIndex([sticker, itemRow({ marketHashName: "Sticker | Crown" })]);

        const wears = index.wearsOf(sticker);

        expect(wears).toEqual([]);
    });

    it("Should give no wear for an item it was not built with", () => {
        const index = new CatalogWearsIndex([FIELD_TESTED]);

        const wears = index.wearsOf(STATTRAK_FIELD_TESTED);

        expect(wears).toEqual([]);
    });
});
