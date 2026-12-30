import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RARE_PATTERN_LOOKUP } from "@/contexts/catalog/external/di/catalog.identifiers";

const FIRE_AND_ICE_SEED = 412;
const BLUE_GEM_SEED = 387;
const TWO_PATTERNS_SEED = 44;
const THREE_PATTERNS_SEED = 2;
const PLAIN_SEED = 500;

const namesOf = (marketHashName: string, patternNumber: number | null) =>
    container.get(RARE_PATTERN_LOOKUP).findNames({ marketHashName, patternNumber });

let container: Container;

describe("RarePatternLookupInMemory", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each([
        ["★ Karambit | Case Hardened (Field-Tested)", BLUE_GEM_SEED, "Blue Gem T1"],
        ["AK-47 | Case Hardened (Well-Worn)", 661, "Blue Gem T1"],
        ["★ Karambit | Marble Fade (Factory New)", FIRE_AND_ICE_SEED, "Fire & Ice 1st Max"],
        ["★ Gut Knife | Marble Fade (Factory New)", 16, "Fire & Ice 2nd Max"],
        ["AWP | PAW (Minimal Wear)", 41, "Gold Cat T1"],
        ["★ Sport Gloves | Pandora's Box (Well-Worn)", 0, "Fewest Well-Worn Scratches T1"],
        ["Desert Eagle | Emerald Jörmungandr (Factory New)", 34, "Hammer Heart"],
        ["★ Talon Knife | Case Hardened (Field-Tested)", 895, "Gold Gem Double-Sided"],
        ["★ Karambit | Case Hardened (Field-Tested)", 939, "Gold Gem Clean"],
        ["MP5-SD | Lab Rats (Field-Tested)", 104, "Rat Left Guard (Inspect Only)"],
        ["XM1014 | XOXO (Field-Tested)", 792, "W Graffiti"],
    ])("Should name the pattern of %p with seed %p", (marketHashName, seed, name) => {
        expect(namesOf(marketHashName, seed)).toEqual([name]);
    });

    it.each([
        ["★ StatTrak™ Karambit | Case Hardened (Field-Tested)", BLUE_GEM_SEED, "Blue Gem T1"],
        ["StatTrak™ AK-47 | Case Hardened (Battle-Scarred)", 661, "Blue Gem T1"],
        ["Souvenir Galil AR | Sandstorm (Field-Tested)", 583, "Max Purple"],
    ])("Should name the pattern of %p as it does for the normal version", (marketHashName, seed, name) => {
        expect(namesOf(marketHashName, seed)).toEqual([name]);
    });

    it.each([
        ["another weapon", "★ M9 Bayonet | Marble Fade (Factory New)", FIRE_AND_ICE_SEED],
        ["another finish", "★ Karambit | Case Hardened (Field-Tested)", FIRE_AND_ICE_SEED],
        ["a finish without patterns", "AK-47 | Redline (Field-Tested)", BLUE_GEM_SEED],
        ["an item that is no skin", "Fracture Case", BLUE_GEM_SEED],
        ["a seed of no pattern", "AWP | PAW (Minimal Wear)", PLAIN_SEED],
        ["no known seed", "★ Karambit | Case Hardened (Field-Tested)", null],
    ])("Should give no name to %s", (_, marketHashName, seed) => {
        expect(namesOf(marketHashName, seed)).toEqual([]);
    });

    it.each([
        ["★ Specialist Gloves | Blackbook (Field-Tested)", TWO_PATTERNS_SEED, ["Ski Mask + D Combos", "Right Hand D"]],
        [
            "★ Specialist Gloves | Blackbook (Field-Tested)",
            THREE_PATTERNS_SEED,
            ["Double Star", "Left Hand Pistol", "Left Hand DED"],
        ],
    ])("Should name every pattern of %p with seed %p, the best first", (marketHashName, seed, names) => {
        expect(namesOf(marketHashName, seed)).toEqual(names);
    });
});
