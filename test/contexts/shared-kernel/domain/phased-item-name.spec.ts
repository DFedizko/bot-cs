import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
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
});
