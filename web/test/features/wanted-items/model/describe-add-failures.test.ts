import { describe, expect, it } from "bun:test";
import { describeAddFailures } from "@/features/wanted-items/model/describe-add-failures";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";
import { asiimovIn, asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";

const WEARS = asiimovWearsBuilder("Factory New", "Field-Tested", "Well-Worn");
const FN = asiimovIn("Factory New").marketHashName;
const FT = asiimovIn("Field-Tested").marketHashName;
const WW = asiimovIn("Well-Worn").marketHashName;

describe("describeAddFailures", () => {
    it("Should say how many were added and why each other wear was not", () => {
        const added = [
            { name: FN, outcome: "already-wanted" as const },
            { name: FT, outcome: "added" as const },
            { name: WW, outcome: "failed" as const },
        ];

        expect(describeAddFailures(added, WEARS, FT)).toBe(
            "Added 1 of 3. Factory New: already in your wanted list. Well-Worn: the bot couldn't add it, try again in a moment.",
        );
    });

    it("Should count a wear the bot couldn't pause as added, and say it bids", () => {
        const added = [
            { name: FN, outcome: "added" as const },
            { name: FT, outcome: "not-paused" as const },
        ];

        expect(describeAddFailures(added, WEARS, FT)).toBe(
            "Added 2 of 2. Field-Tested: added, but the bot couldn't pause it, so it is bidding now.",
        );
    });

    it("Should say nothing when every wear was added", () => {
        const added = [
            { name: FN, outcome: "added" as const },
            { name: FT, outcome: "added" as const },
        ];

        expect(describeAddFailures(added, WEARS, FT)).toBeNull();
    });

    it("Should leave the picked item alone to its own messages", () => {
        expect(describeAddFailures([{ name: FT, outcome: "failed" }], WEARS, FT)).toBeNull();
    });

    it("Should name a phase it couldn't add with its wear", () => {
        const [ruby, sapphire] = [
            dopplerItemBuilder("Ruby", "Factory New"),
            dopplerItemBuilder("Sapphire", "Minimal Wear"),
        ];
        const added = [
            { name: ruby.marketHashName, outcome: "added" as const },
            { name: sapphire.marketHashName, outcome: "already-wanted" as const },
        ];

        expect(describeAddFailures(added, [ruby, sapphire], ruby.marketHashName)).toBe(
            "Added 1 of 2. Sapphire, Minimal Wear: already in your wanted list.",
        );
    });

    it("Should name the one other wear it couldn't add", () => {
        expect(describeAddFailures([{ name: FN, outcome: "already-wanted" }], WEARS, FT)).toBe(
            "Added 0 of 1. Factory New: already in your wanted list.",
        );
    });
});
