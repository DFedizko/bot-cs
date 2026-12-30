import { RARE_PATTERNS } from "@/contexts/catalog/infrastructure/rare-patterns/rare-patterns";

const LOWEST_SEED = 0;
const HIGHEST_SEED = 1000;

const isSeed = (seed: number) => Number.isInteger(seed) && seed >= LOWEST_SEED && seed <= HIGHEST_SEED;

const PATTERNS = RARE_PATTERNS.flatMap(({ weapons, finish, patterns }) =>
    patterns.map((pattern) => ({ ...pattern, skin: `${weapons.join(", ")} | ${finish}` })),
);

describe("RARE_PATTERNS", () => {
    it("Should hold only seeds from 0 to 1000", () => {
        const wrong = PATTERNS.filter(({ seeds }) => !seeds.every(isSeed));

        expect(wrong).toEqual([]);
    });

    it("Should hold no pattern without a name or seeds", () => {
        const empty = PATTERNS.filter(({ name, seeds }) => name === "" || seeds.length === 0);

        expect(empty).toEqual([]);
    });

    it("Should name no seed twice in one pattern", () => {
        const repeated = PATTERNS.filter(({ seeds }) => new Set(seeds).size !== seeds.length);

        expect(repeated).toEqual([]);
    });

    it("Should name every weapon, never any of them", () => {
        const weapons = RARE_PATTERNS.flatMap((list) => list.weapons);

        expect(weapons).not.toContain("Any");
        expect(RARE_PATTERNS.every((list) => list.weapons.length > 0)).toBe(true);
    });
});
