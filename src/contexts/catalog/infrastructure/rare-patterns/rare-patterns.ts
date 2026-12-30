import { AWP_PATTERNS } from "./awp.patterns";
import { CASE_HARDENED_GUNS } from "./case-hardened-guns.patterns";
import { CASE_HARDENED_OTHER_KNIVES } from "./case-hardened-other-knives.patterns";
import { CASE_HARDENED_TOP_KNIVES } from "./case-hardened-top-knives.patterns";
import { CRIMSON_WEB_PATTERNS } from "./crimson-web.patterns";
import { GLOVES_PATTERNS } from "./gloves.patterns";
import { HEAT_TREATED_PATTERNS } from "./heat-treated.patterns";
import { MARBLE_FADE_PATTERNS } from "./marble-fade.patterns";
import { OTHER_GUNS_PATTERNS } from "./other-guns.patterns";
import type { SkinPatterns } from "./skin-patterns";
import { XOXO_PATTERNS } from "./xoxo.patterns";

export const RARE_PATTERNS: readonly SkinPatterns[] = [
    ...MARBLE_FADE_PATTERNS,
    ...CASE_HARDENED_GUNS,
    ...CASE_HARDENED_TOP_KNIVES,
    ...CASE_HARDENED_OTHER_KNIVES,
    ...HEAT_TREATED_PATTERNS,
    ...CRIMSON_WEB_PATTERNS,
    ...AWP_PATTERNS,
    ...XOXO_PATTERNS,
    ...OTHER_GUNS_PATTERNS,
    ...GLOVES_PATTERNS,
];
