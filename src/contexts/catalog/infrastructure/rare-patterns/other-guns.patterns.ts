import type { SkinPatterns } from "./skin-patterns";

export const OTHER_GUNS_PATTERNS: readonly SkinPatterns[] = [
    {
        weapons: ["Glock-18"],
        finish: "Moonrise",
        patterns: [
            { name: "Center Star", seeds: [58, 59, 66, 90, 102, 224, 601, 628, 694, 706, 837, 864] },
            { name: "Front Star", seeds: [19, 109, 142, 165, 194, 237, 302, 403, 475, 487, 509, 800, 958] },
            { name: "Back Star", seeds: [31, 38, 95, 121, 281, 355, 385, 484, 617, 630, 667, 737, 913] },
        ],
    },
    {
        weapons: ["Desert Eagle"],
        finish: "Emerald Jörmungandr",
        patterns: [
            { name: "Tip Snake T1", seeds: [966, 725, 222, 221, 712, 301, 808, 847] },
            { name: "Tip Snake T2", seeds: [452, 970, 947, 967, 814, 609, 200, 713] },
            { name: "Tip Snake T3", seeds: [988, 653, 46, 618, 745] },
            { name: "Grip Snake T1", seeds: [239, 757] },
            { name: "Grip Snake T2", seeds: [707, 457, 337, 852, 189] },
            { name: "Grip Snake T3", seeds: [94, 341, 367, 54, 8, 408] },
            { name: "Sticker Snake T1", seeds: [21, 772, 166, 854, 23, 259, 774] },
            { name: "Sticker Snake T2", seeds: [784, 541, 323, 890, 935, 526, 662] },
            { name: "Sticker Snake T3", seeds: [231, 70, 738, 140, 172, 596] },
            { name: "2 Snakes T1", seeds: [691, 351, 378] },
            { name: "2 Snakes T2", seeds: [741, 617, 564, 256, 723] },
            { name: "2 Snakes T3", seeds: [689, 631, 393, 428] },
            { name: "3 Snakes T1", seeds: [377, 150, 401, 793, 822] },
            { name: "3 Snakes T2", seeds: [380, 315, 235, 282] },
            { name: "3 Snakes T3", seeds: [580, 400, 812] },
            { name: "Back Snake T1", seeds: [251, 838, 127, 525, 381, 887] },
            { name: "Back Snake T2", seeds: [549, 717, 91, 125] },
            { name: "Back Snake T3", seeds: [35, 292, 799, 513, 273] },
            { name: "Hammer Snake T1", seeds: [58, 467, 626] },
            { name: "Hammer Snake T2", seeds: [954, 348, 390] },
            { name: "Hammer Snake T3", seeds: [957, 952, 26, 291] },
            { name: "Hammer Heart", seeds: [34] },
        ],
    },
    {
        weapons: ["MP5-SD"],
        finish: "Lab Rats",
        patterns: [
            { name: "Rat Handguard", seeds: [514, 510, 55, 570, 835, 777, 404, 552, 990, 939, 361, 572, 771] },
            { name: "Rat Over Trigger", seeds: [625, 450, 471, 640, 736, 44, 343] },
            { name: "Rat Silencer", seeds: [133, 297, 479, 979, 927, 590, 616, 174, 554, 424, 689, 845, 310] },
            { name: "Rat Left Guard (Inspect Only)", seeds: [104, 66, 255, 558, 706, 298, 119, 899, 519, 379] },
            {
                name: "Mama Handguard",
                seeds: [952, 182, 360, 234, 463, 103, 467, 773, 334, 546, 577, 598, 403, 605, 447, 124, 115],
            },
            { name: "Mama Silencer", seeds: [135, 984, 409, 87, 320, 913, 194, 694, 95, 983, 758] },
            { name: "Red Fade", seeds: [59, 237, 462, 797, 859, 212, 800, 864, 369, 740, 446] },
        ],
    },
    {
        weapons: ["MAC-10"],
        finish: "Arabesque Mosaic",
        patterns: [
            { name: "Moon T1", seeds: [52, 221, 521, 609, 661, 713, 765, 791, 817, 869, 892, 921] },
            {
                name: "Moon T2",
                seeds: [
                    157, 160, 189, 303, 327, 420, 453, 505, 532, 557, 587, 721, 723, 840, 847, 907, 941, 949, 944, 848,
                    588, 497, 43,
                ],
            },
            {
                name: "Moon T3",
                seeds: [
                    15, 184, 208, 250, 285, 373, 400, 466, 473, 612, 689, 703, 714, 736, 754, 788, 814, 918, 947, 960,
                    963, 970,
                ],
            },
            { name: "Pyramid T1", seeds: [88, 91, 103, 124, 319, 383, 460, 508, 624, 756, 836, 867, 954] },
            { name: "Pyramid T2", seeds: [35, 99, 126, 446, 538, 602, 620, 735, 819, 829, 922, 936] },
            { name: "Pyramid and Sun T1", seeds: [86, 94, 108, 345, 362, 368, 391, 447, 468, 535, 547, 795, 961] },
            { name: "Pyramid and Sun T2", seeds: [3, 100, 275, 393, 436, 474, 582, 648, 670, 702, 807, 987, 962] },
            { name: "Small Pyramid T1", seeds: [229, 266, 347, 615, 675, 700, 292, 360, 565] },
            { name: "Sun T1", seeds: [107, 125, 251, 263, 419, 425, 432, 511, 731, 759, 831, 849] },
            {
                name: "Sun T2",
                seeds: [
                    278, 410, 429, 534, 603, 690, 692, 846, 972, 209, 312, 331, 353, 564, 584, 715, 870, 915, 946, 959,
                ],
            },
            { name: "Tower T1 Group A", seeds: [18, 71, 155, 213, 306, 330, 452, 561, 611, 965, 979] },
            { name: "Tower T1 Group B", seeds: [28, 68, 180, 370, 399, 618, 635, 808] },
            { name: "Moon and Tower T1", seeds: [2, 74, 129, 133, 274, 297, 301, 328, 408, 412, 764, 871, 996] },
            {
                name: "Sun and Moon",
                seeds: [62, 106, 120, 136, 151, 249, 265, 272, 340, 380, 423, 458, 647, 763, 820, 876],
            },
        ],
    },
    {
        weapons: ["Galil AR"],
        finish: "Sandstorm",
        patterns: [
            { name: "Max Purple", seeds: [583, 761, 739, 178] },
            { name: "Max White", seeds: [555, 449, 873, 352] },
            { name: "Max Tan", seeds: [786, 783, 774] },
        ],
    },
];
