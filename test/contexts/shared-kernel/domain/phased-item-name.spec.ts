import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { PhasedItemName } from "@/contexts/shared-kernel/domain/phased-item-name";

const DOPPLER = "★ Karambit | Doppler (Factory New)";
const GAMMA_DOPPLER = "★ StatTrak™ Gut Knife | Gamma Doppler (Minimal Wear)";
const NUMBERED_PHASES = [DopplerPhase.PHASE_1, DopplerPhase.PHASE_2, DopplerPhase.PHASE_3, DopplerPhase.PHASE_4];
const DOPPLER_PHASES = [...NUMBERED_PHASES, DopplerPhase.RUBY, DopplerPhase.SAPPHIRE, DopplerPhase.BLACK_PEARL];
const GAMMA_PHASES = [...NUMBERED_PHASES, DopplerPhase.EMERALD];
const PHASED = [
    ...DOPPLER_PHASES.map((phase) => ({ item: DOPPLER, phase })),
    ...GAMMA_PHASES.map((phase) => ({ item: GAMMA_DOPPLER, phase })),
];
const LONGEST_ITEM = "★ StatTrak™ Butterfly Knife | Gamma Doppler (Battle-Scarred)";
const WITHOUT_PHASES = [
    "AK-47 | Redline (Field-Tested)",
    "Sticker | Doppler Poison Frog (Foil)",
    "★ Karambit",
    `${DOPPLER} - ${DopplerPhase.RUBY}`,
];
const NOT_PHASED = [
    DOPPLER,
    GAMMA_DOPPLER,
    "AK-47 | Redline (Field-Tested) - Phase 2",
    "Sticker | Doppler Poison Frog (Foil) - Phase 2",
    `${DOPPLER} - Phase 5`,
    `${DOPPLER} - phase 2`,
    `${DOPPLER} - Phase 2 `,
    `${DOPPLER} - Emerald`,
    `${GAMMA_DOPPLER} - Ruby`,
    "Dreams & Nightmares Case",
    "",
];

describe("PhasedItemName", () => {
    it.each(PHASED)("Should read $phase after $item", ({ item, phase }) => {
        const name = PhasedItemName.read(`${item} - ${phase}`);

        expect(name.getValue()).toEqual({ itemName: item, phase });
    });

    it.each(NOT_PHASED)("Should leave the name %p untouched, without a phase", (marketHashName) => {
        const name = PhasedItemName.read(marketHashName);

        expect(name.getValue()).toEqual({ itemName: marketHashName, phase: null });
    });

    it.each(PHASED)("Should name $phase of $item as the marketplace does", ({ item, phase }) => {
        const name = PhasedItemName.of(item, phase);

        expect(name.getMarketHashName()).toBe(`${item} - ${phase}`);
    });

    it("Should give the name it read back", () => {
        const name = PhasedItemName.read("Glock-18 | Gamma Doppler (Field-Tested) - Emerald");

        expect(name.getMarketHashName()).toBe("Glock-18 | Gamma Doppler (Field-Tested) - Emerald");
    });

    it("Should give the plain name of an item without a phase", () => {
        const name = PhasedItemName.read(DOPPLER);

        expect(name.getMarketHashName()).toBe(DOPPLER);
    });

    it.each(GAMMA_PHASES)("Should fit the longest name with %s in a market hash name", (phase) => {
        const name = PhasedItemName.of(LONGEST_ITEM, phase).getMarketHashName();

        expect(new MarketHashName(name).getValue()).toBe(name);
    });

    it.each([DOPPLER, GAMMA_DOPPLER])("Should say that %s lacks its phase", (marketHashName) => {
        expect(PhasedItemName.read(marketHashName).lacksPhase()).toBe(true);
    });

    it.each(WITHOUT_PHASES)("Should not say that %s lacks a phase", (marketHashName) => {
        expect(PhasedItemName.read(marketHashName).lacksPhase()).toBe(false);
    });
});
