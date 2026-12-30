import type { PatternedItem, RarePatternLookup } from "../../application/look-up-rare-patterns/rare-pattern-lookup";
import { RARE_PATTERNS } from "./rare-patterns";
import type { SkinPatterns } from "./skin-patterns";

export class RarePatternLookupInMemory implements RarePatternLookup {
    private static readonly SKIN_NAME =
        /^(?:★ )?(?:StatTrak™ |Souvenir )?(?<weapon>[^|]+) \| (?<finish>[^|]+) \([^()]+\)$/;

    findNames({ marketHashName, patternNumber }: PatternedItem): string[] {
        if (patternNumber === null) return [];
        return this.findSkins(marketHashName)
            .flatMap(({ patterns }) => patterns)
            .filter(({ seeds }) => seeds.includes(patternNumber))
            .map(({ name }) => name);
    }

    private findSkins(marketHashName: string): SkinPatterns[] {
        const { weapon, finish } = RarePatternLookupInMemory.SKIN_NAME.exec(marketHashName)?.groups ?? {};
        return RARE_PATTERNS.filter((skin) => skin.finish === finish && skin.weapons.includes(weapon));
    }
}
