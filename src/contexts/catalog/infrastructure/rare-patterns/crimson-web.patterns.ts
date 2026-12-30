import type { SkinPatterns } from "./skin-patterns";

export const CRIMSON_WEB_PATTERNS: readonly SkinPatterns[] = [
    {
        weapons: ["Karambit"],
        finish: "Crimson Web",
        patterns: [
            {
                name: "Crimson Web T1",
                seeds: [
                    10, 21, 59, 60, 86, 92, 112, 148, 162, 172, 189, 235, 251, 257, 309, 310, 324, 334, 377, 390, 411,
                    453, 460, 461, 515, 526, 532, 571, 629, 689, 779, 786, 803, 813, 842, 904, 911, 958, 964, 977, 983,
                ],
            },
            {
                name: "Crimson Web T2",
                seeds: [
                    16, 17, 19, 22, 30, 32, 40, 43, 48, 52, 54, 113, 117, 123, 125, 133, 215, 231, 233, 242, 245, 379,
                    388, 397, 412, 421, 423, 464, 485, 506, 520, 544, 550, 614, 619, 627, 662, 687, 699, 716, 718, 723,
                    724, 740, 746, 815, 818, 821, 832, 914, 932, 934, 940, 948, 962, 965,
                ],
            },
            {
                name: "Crimson Web T3",
                seeds: [
                    3, 5, 20, 33, 41, 44, 46, 55, 57, 70, 85, 99, 107, 110, 111, 246, 252, 255, 263, 266, 273, 275, 281,
                    284, 288, 498, 501, 503, 504, 511, 512, 513, 886,
                ],
            },
        ],
    },
    {
        weapons: ["M9 Bayonet"],
        finish: "Crimson Web",
        patterns: [
            { name: "Triple Web T1", seeds: [72, 13, 375, 646, 944, 114, 513, 857, 718, 297] },
            { name: "Three Webs", seeds: [333, 411, 469, 553, 651] },
        ],
    },
    {
        weapons: ["Bayonet"],
        finish: "Crimson Web",
        patterns: [{ name: "Three Webs", seeds: [130, 147, 347, 451, 489] }],
    },
    { weapons: ["Classic Knife"], finish: "Crimson Web", patterns: [{ name: "Three Webs", seeds: [107, 847] }] },
    { weapons: ["Huntsman Knife"], finish: "Crimson Web", patterns: [{ name: "Three Webs", seeds: [169, 532, 934] }] },
    { weapons: ["Bowie Knife"], finish: "Crimson Web", patterns: [{ name: "Three Webs", seeds: [353, 624] }] },
    { weapons: ["Ursus Knife"], finish: "Crimson Web", patterns: [{ name: "Three Webs", seeds: [35] }] },
    {
        weapons: ["Gut Knife"],
        finish: "Crimson Web",
        patterns: [{ name: "Three Webs", seeds: [100, 163, 339, 359, 765] }],
    },
];
