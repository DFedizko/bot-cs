import { describe, expect, it } from "bun:test";
import { DOPPLER_PHASES } from "@/shared/model/doppler-phase/doppler-phases";
import { readDopplerPhase } from "@/shared/model/doppler-phase/read-doppler-phase";

const GLOCK = "Glock-18 | Gamma Doppler (Field-Tested)";

describe("readDopplerPhase", () => {
    it.each(DOPPLER_PHASES)("Should read %s from the end of a market name", (phase) => {
        expect(readDopplerPhase(`${GLOCK} - ${phase}`)).toBe(phase);
    });

    it.each([GLOCK, "AK-47 | Redline (Field-Tested) - Ruby", "Sticker | Crown (Foil)", `${GLOCK} - Phase 9`])(
        "Should read no phase from %s",
        (name) => {
            expect(readDopplerPhase(name)).toBeNull();
        },
    );
});
