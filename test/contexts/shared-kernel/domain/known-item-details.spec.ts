import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { KnownItemDetails, type ReportedItem } from "@/contexts/shared-kernel/domain/known-item-details";

const SKIN = "AK-47 | Case Hardened (Field-Tested)";
const DOPPLER = "★ Karambit | Doppler (Factory New) - Phase 2";
const FADE = 97.5;
const BLUE = 0.62;
const STICKER = { name: "Sticker | Crown (Foil)", slot: 2, stickerId: 4001, wear: 0.1, offsetX: 0.25, offsetY: -0.5 };
const CHARM = { name: "Charm | Lil' Ava", slot: 0, charmId: 12 };
const NOT_NUMBERS = ["97.5", Number.NaN, Number.POSITIVE_INFINITY, {}, true, null, undefined];
const NOT_NAMES = [undefined, null, "", "  ", 7, {}];

const reported = (overrides: Partial<ReportedItem> = {}): ReportedItem => ({
    marketHashName: SKIN,
    fadePercentage: null,
    bluePercentage: null,
    stickers: [],
    charms: [],
    ...overrides,
});

describe("KnownItemDetails", () => {
    it("Should keep every detail as it was reported", () => {
        const item = { fadePercentage: FADE, bluePercentage: BLUE, stickers: [STICKER], charms: [CHARM] };

        const details = KnownItemDetails.from(reported({ marketHashName: DOPPLER, ...item }));

        expect(details).toEqual({ ...item, phase: DopplerPhase.PHASE_2 });
    });

    it("Should leave unknown what wasn't reported", () => {
        const details = KnownItemDetails.from({ marketHashName: SKIN, stickers: null, charms: null });

        expect(details).toEqual({
            fadePercentage: null,
            bluePercentage: null,
            stickers: null,
            charms: null,
            phase: null,
        });
    });

    it("Should keep a sticker and a charm reported with nothing but their names", () => {
        const applied = { stickers: [{ name: STICKER.name }], charms: [{ name: CHARM.name }] };

        const { stickers, charms } = KnownItemDetails.from(reported(applied));

        expect({ stickers, charms }).toEqual({
            stickers: [{ name: STICKER.name, slot: null, stickerId: null, wear: null, offsetX: null, offsetY: null }],
            charms: [{ name: CHARM.name, slot: null, charmId: null }],
        });
    });

    it.each(NOT_NUMBERS)("Should drop a percentage of %p and keep the rest", (percentage) => {
        const details = KnownItemDetails.from(reported({ fadePercentage: percentage, bluePercentage: BLUE }));

        expect(details).toMatchObject({ fadePercentage: null, bluePercentage: BLUE });
    });

    it.each(NOT_NAMES)("Should drop a sticker and a charm named %p and keep the others", (name) => {
        const applied = { stickers: [{ ...STICKER, name }, STICKER], charms: [{ ...CHARM, name }, CHARM] };

        const details = KnownItemDetails.from(reported(applied));

        expect(details).toMatchObject({ stickers: [STICKER], charms: [CHARM] });
    });

    it("Should keep a sticker whose slot is of a strange type, without the slot", () => {
        const { stickers } = KnownItemDetails.from(reported({ stickers: [{ ...STICKER, slot: "left" }] }));

        expect(stickers).toEqual([{ ...STICKER, slot: null }]);
    });
});
