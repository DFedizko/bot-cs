import { describe, expect, it } from "bun:test";
import { lacksDopplerPhase } from "@/shared/model/doppler-phase/lacks-doppler-phase";

describe("lacksDopplerPhase", () => {
    it.each(["★ Karambit | Doppler (Factory New)", "★ StatTrak™ Flip Knife | Gamma Doppler (Minimal Wear)"])(
        "Should say that %s lacks its phase",
        (name) => {
            expect(lacksDopplerPhase(name)).toBe(true);
        },
    );

    it.each([
        "★ Karambit | Doppler (Factory New) - Ruby",
        "★ Karambit | Fade (Factory New)",
        "Sticker | Doppler Poison Frog (Foil)",
        "★ Karambit",
    ])("Should not say that %s lacks a phase", (name) => {
        expect(lacksDopplerPhase(name)).toBe(false);
    });
});
