export type RarePattern = { name: string; seeds: readonly number[] };

export type SkinPatterns = {
    weapons: readonly string[];
    finish: string;
    patterns: readonly RarePattern[];
};
