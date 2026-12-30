export type PatternedItem = {
    marketHashName: string;
    patternNumber: number | null;
};

export interface RarePatternLookup {
    findNames(item: PatternedItem): string[];
}
