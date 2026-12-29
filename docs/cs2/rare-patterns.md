# CS2 rare patterns

Every rare CS2 pattern we found, with its seeds, and how the bot can recognize it. Collected on 2026-12-29 04:28 UTC from the sources at the end; weapons and paint indexes come from the ByMykel data the bot already uses.

Seed lists are **collectors' opinions**, not Valve data: sites disagree, and prices follow fashion. Check a seed in a pattern viewer before paying more for it.

## How to search

Each table row repeats its weapon and finish, so one text search is enough:

| To find                       | Search for                                                   |
| ----------------------------- | ------------------------------------------------------------ |
| Everything about a skin       | its name, such as `Karambit` or `PAW`                        |
| What a seed means on a weapon | `grep -E "^\| Karambit .*\b387\b" docs/cs2/rare-patterns.md` |
| One kind of pattern           | its name, such as `Blue Gem T1` or `Fire & Ice`              |

## Index

1. [Words used here](#1-words-used-here)
2. [What the bot can see before buying](#2-what-the-bot-can-see-before-buying)
3. [Find by weapon](#3-find-by-weapon)
4. [Doppler and Gamma Doppler: phases and gems](#4-doppler-and-gamma-doppler-phases-and-gems)
5. [Fade percentages](#5-fade-percentages)
6. [Marble Fade: Fire & Ice](#6-marble-fade-fire--ice)
7. [Case Hardened: blue gems and gold gems](#7-case-hardened-blue-gems-and-gold-gems)
8. [Heat Treated](#8-heat-treated)
9. [Crimson Web](#9-crimson-web)
10. [Slaughter](#10-slaughter)
11. [Characters and drawings in a special position](#11-characters-and-drawings-in-a-special-position)
12. [Dominant colours](#12-dominant-colours)
13. [Gloves](#13-gloves)
14. [Charms](#14-charms)
15. [Doubts and gaps](#15-doubts-and-gaps)
16. [Sources](#16-sources)

## 1. Words used here

| Word             | Meaning                                                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Seed             | Also "pattern index" or "paint seed": a number from 0 to 1000 that decides where the drawing falls on the item. It never changes |
| Paint index      | The number of the finish itself. Each Doppler phase has its own                                                                  |
| Playside         | The side of the knife or weapon its owner sees in the game                                                                       |
| Tier (T1, T2...) | Collectors' ranking inside one weapon, T1 being the best. Tiers of different sites aren't the same scale                         |
| Overpay          | What a buyer pays above the normal price for the pattern                                                                         |

A seed only means something together with its weapon and finish: 387 is the best Karambit Case Hardened, and nothing special on most other skins.

## 2. What the bot can see before buying

**Checked:** 2026-12-29 04:28 UTC.

Checked in CSGOEmpire's listings (420 items) and in its `new_item` message.

| Pattern                                                                | Seen before buying? | How                                                                                                                      |
| ---------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Doppler and Gamma Doppler phases, Ruby, Sapphire, Black Pearl, Emerald | **Yes**             | At the end of the name: `★ Karambit \| Doppler (Factory New) - Ruby`                                                     |
| Fade percentage                                                        | **Yes**             | `fade_percentage`, for Fade (not for Marble Fade)                                                                        |
| How blue a Case Hardened or Heat Treated is                            | **Partly**          | `blue_percentage`. It says how much blue, not where: the seed decides the tier                                           |
| Fire & Ice, blue gem tiers, webs, characters, gloves                   | **No**              | They depend on the seed, which CSGOEmpire doesn't send. `preview_id` comes with most items, but what it gives is unknown |
| Any seed, after receiving the item                                     | **Yes**             | Steam's inventory gives the seed and the full float                                                                      |

CSGOEmpire's recommended price ignores the seed, so for a rare pattern "% over recommended" says little: a Desert Eagle Heat Treated was listed at 1,000 times its recommended price.

## 3. Find by weapon

**Checked:** 2026-12-29 04:28 UTC.

| Weapon            | Rare patterns                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| AK-47             | Case Hardened (7)                                                                                             |
| AWP               | Fade (5), PAW (11), POP AWP (11), Electric Hive (12)                                                          |
| Bayonet           | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Bowie Knife       | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Butterfly Knife   | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| CZ75-Auto         | Crimson Web (9)                                                                                               |
| Classic Knife     | Fade (5), Case Hardened (7), Crimson Web (9), Slaughter (10)                                                  |
| Desert Eagle      | Heat Treated (8), Crimson Web (9), Emerald Jörmungandr (11)                                                   |
| Driver Gloves     | Wave Chaser (13)                                                                                              |
| Falchion Knife    | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Five-SeveN        | Case Hardened (7), Heat Treated (8), Kami (11), Berries And Cherries (12), Neon Kimono (12)                   |
| Flip Knife        | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Galil AR          | Sandstorm (12)                                                                                                |
| Glock-18          | Gamma Doppler (4), Fade (5), Moonrise (11), Grinder (12)                                                      |
| Gut Knife         | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Hand Wraps        | Slaughter (10), Overprint (13)                                                                                |
| Huntsman Knife    | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Hydra Gloves      | Case Hardened (7)                                                                                             |
| Karambit          | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Kukri Knife       | Fade (5), Case Hardened (7), Crimson Web (9), Slaughter (10)                                                  |
| M4A1-S            | Fade (5)                                                                                                      |
| M9 Bayonet        | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| MAC-10            | Fade (5), Case Hardened (7), Arabesque Mosaic (11)                                                            |
| MP5-SD            | Lab Rats (11)                                                                                                 |
| MP7               | Fade (5)                                                                                                      |
| Navaja Knife      | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| Nomad Knife       | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| Paracord Knife    | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| R8 Revolver       | Fade (5), Crimson Web (9)                                                                                     |
| SCAR-20           | Crimson Web (9)                                                                                               |
| Shadow Daggers    | Doppler (4), Gamma Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10) |
| Skeleton Knife    | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| Specialist Gloves | Fade (5), Marble Fade (6), Crimson Web (9), Crimson Kimono, Blackbook, Cloud Chaser (13)                      |
| Sport Gloves      | Occult, Ultra Violent, Pandora's Box, Big Game (13)                                                           |
| Stiletto Knife    | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| Survival Knife    | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| Talon Knife       | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| UMP-45            | Fade (5)                                                                                                      |
| Ursus Knife       | Doppler (4), Fade (5), Marble Fade (6), Case Hardened (7), Crimson Web (9), Slaughter (10)                    |
| XM1014            | XOXO (11)                                                                                                     |

The number is the section.

## 4. Doppler and Gamma Doppler: phases and gems

**Checked:** 2026-12-29 04:28 UTC.

The phase comes from the **paint index, not the seed**. Steam sells all phases under one market name; CSGOEmpire adds the phase to the name.

| Finish        | Phase or gem | Paint indexes | Look                                       |
| ------------- | ------------ | ------------- | ------------------------------------------ |
| Doppler       | Black Pearl  | 417, 617      | dark, purple and blue                      |
| Doppler       | Ruby         | 415           | all red                                    |
| Doppler       | Sapphire     | 416, 619      | all blue                                   |
| Doppler       | Phase 1      | 418, 852      | dark with some pink                        |
| Doppler       | Phase 2      | 419, 618, 853 | pink; the most wanted normal phase         |
| Doppler       | Phase 3      | 420, 854      | dark blue and green; usually the cheapest  |
| Doppler       | Phase 4      | 421, 855      | bright blue; second most wanted            |
| Gamma Doppler | Emerald      | 568, 1119     | all green                                  |
| Gamma Doppler | Phase 1      | 569, 1120     |                                            |
| Gamma Doppler | Phase 2      | 570, 1121     | bright green; the most wanted normal phase |
| Gamma Doppler | Phase 3      | 571, 1122     |                                            |
| Gamma Doppler | Phase 4      | 572, 1123     |                                            |

- **Doppler:** Bayonet, Bowie Knife, Butterfly Knife, Falchion Knife, Flip Knife, Gut Knife, Huntsman Knife, Karambit, M9 Bayonet, Navaja Knife, Nomad Knife, Paracord Knife, Shadow Daggers, Skeleton Knife, Stiletto Knife, Survival Knife, Talon Knife, Ursus Knife.
- **Gamma Doppler:** Bayonet, Bowie Knife, Butterfly Knife, Falchion Knife, Flip Knife, Glock-18, Gut Knife, Huntsman Knife, Karambit, M9 Bayonet, Shadow Daggers.
- **Inside a phase, the seed still matters a little:** "max pink" or "Pink Galaxy" Phase 2 (one guide puts seed 350 on top for the Bayonet; another disputes it) and "max blue" Phase 4. No reliable list was found.
- Some sites say that seeds 900 to 1000 give the gems. That is wrong: the paint index decides.

## 5. Fade percentages

**Checked:** 2026-12-29 04:28 UTC.

The percentage says how much of the full colour range the item shows. It goes from about 80% to 100%, and collectors pay more from about 95%. CSGOEmpire sends it, so seeds are rarely needed.

- **Weapons:** AWP, Bayonet, Bowie Knife, Butterfly Knife, Classic Knife, Falchion Knife, Flip Knife, Glock-18, Gut Knife, Huntsman Knife, Karambit, Kukri Knife, M4A1-S, M9 Bayonet, MAC-10, MP7, Navaja Knife, Nomad Knife, Paracord Knife, R8 Revolver, Shadow Daggers, Skeleton Knife, Specialist Gloves, Stiletto Knife, Survival Knife, Talon Knife, UMP-45, Ursus Knife.
- **Close relatives:** Acid Fade (SSG 08) and Amber Fade (AUG, Galil AR, MAC-10, P2000, R8 Revolver, Sawed-Off); collectors also rank these, but we found no list.
- **M4A1-S, MP7 and Specialist Gloves:** check that `fade_percentage` comes for them before using it.
- **Fullest seeds on the Kukri and Butterfly Knife:** 763 (100%), 575 (99.99%), 897 (99.99%); on the Kukri also 636 (99.98%).
- **Karambit:** 412 is given as the fullest.

## 6. Marble Fade: Fire & Ice

**Checked:** 2026-12-29 04:28 UTC.

**Fire & Ice** has only red and blue on the playside, with no yellow. "1st Max" is the best. It exists on the **Karambit, Bayonet, Flip Knife and Gut Knife**, and those four share the same seeds: 136 of about 1,000. Two sites give exactly the same list.

| Weapon                                   | Finish      | Pattern                             | Seeds                                                                                                                                                                                                                                                          | Source |
| ---------------------------------------- | ----------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 1st Max                  | 412                                                                                                                                                                                                                                                            | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 2nd Max                  | 16, 146, 241, 359, 393, 541, 602, 649, 688, 701                                                                                                                                                                                                                | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 3rd Max                  | 152, 281, 292, 344, 628, 673, 743, 777, 792, 994                                                                                                                                                                                                               | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 4th Max                  | 48, 126, 129, 332, 780, 787, 874, 908, 918, 923                                                                                                                                                                                                                | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 5th Max                  | 182, 204, 252, 457, 522, 578, 652, 660, 685, 705, 736, 832, 988                                                                                                                                                                                                | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 6th Max                  | 112, 230, 340, 356, 444, 452, 471, 607, 621, 631, 761, 773, 873, 876, 982                                                                                                                                                                                      | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 7th Max                  | 8, 14, 32, 58, 108, 213, 233, 243, 274, 405, 454, 614, 653, 683, 728, 732, 770, 795, 803, 826, 867, 949                                                                                                                                                        | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 8th Max                  | 5, 178, 188, 202, 337, 378, 406, 461, 539, 696, 702, 854, 966, 971                                                                                                                                                                                             | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 9th Max                  | 68, 121, 149, 165, 171, 206, 287, 370, 493, 499, 516, 637, 655, 656, 672, 706, 766, 817, 922, 959, 997                                                                                                                                                         | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fire & Ice 10th Max                 | 28, 156, 177, 238, 402, 545, 546, 553, 559, 589, 591, 725, 764, 791, 810, 844, 858, 868, 972, 977                                                                                                                                                              | A, B   |
| Karambit, Bayonet, Flip Knife, Gut Knife | Marble Fade | Fake Fire & Ice T1, a little yellow | 9, 27, 90, 110, 125, 183, 195, 203, 232, 254, 329, 351, 372, 397, 404, 441, 448, 459, 473, 483, 537, 561, 590, 626, 632, 647, 710, 727, 753, 756, 785, 805, 809, 818, 869, 909, 930, 941, 962, 976, 980, 989                                                   | A, B   |
| Karambit                                 | Marble Fade | Fake Fire & Ice T2, visible yellow  | 60, 62, 71, 98, 148, 170, 196, 216, 222, 234, 266, 304, 307, 309, 315, 321, 328, 333, 364, 368, 400, 411, 413, 415, 438, 445, 463, 485, 489, 496, 506, 535, 570, 582, 593, 605, 630, 663, 667, 670, 674, 691, 717, 723, 746, 794, 822, 845, 846, 931, 948, 958 | A, B   |

Other names, without a seed list: **Tricolor** (balanced red, blue and yellow; "max red tip" and "max blue tip" are better) and yellow tip. On the other Marble Fade knives, collectors look for the reddest and bluest playside, and only "fake" Fire & Ice exists: seed 763 is given as the best on the Talon Knife.

- **Marble Fade exists on:** Bayonet, Bowie Knife, Butterfly Knife, Falchion Knife, Flip Knife, Gut Knife, Huntsman Knife, Karambit, M9 Bayonet, Navaja Knife, Nomad Knife, Paracord Knife, Shadow Daggers, Skeleton Knife, Specialist Gloves, Stiletto Knife, Survival Knife, Talon Knife, Ursus Knife.

## 7. Case Hardened: blue gems and gold gems

**Checked:** 2026-12-29 04:28 UTC.

A **blue gem** is mostly blue on the playside, or on the top for guns; a **gold gem** is mostly gold. Where the blue falls matters more than the total. Famous ones: AK-47 **661** ("Scar"), Karambit **387** (the best known, almost all blue), Five-SeveN **278**, M9 Bayonet **601**.

- **Case Hardened exists on:** AK-47, Bayonet, Bowie Knife, Butterfly Knife, Classic Knife, Falchion Knife, Five-SeveN, Flip Knife, Gut Knife, Huntsman Knife, Hydra Gloves, Karambit, Kukri Knife, M9 Bayonet, MAC-10, Navaja Knife, Nomad Knife, Paracord Knife, Shadow Daggers, Skeleton Knife, Stiletto Knife, Survival Knife, Talon Knife, Ursus Knife.

### Blue gems, every tier

AK-47, Five-SeveN and MAC-10 were compared in two sites and match number by number.

| Weapon          | Finish        | Pattern     | Seeds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Source |
| --------------- | ------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AK-47           | Case Hardened | Blue Gem T1 | 661, 151, 955, 321, 387, 670, 179                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | A, B   |
| AK-47           | Case Hardened | Blue Gem T2 | 592, 4, 905, 13, 168, 429                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A, B   |
| AK-47           | Case Hardened | Blue Gem T3 | 555, 442, 978, 139, 828, 969, 750, 695, 103, 112, 733, 844, 228, 868, 434, 698, 74, 996, 760, 375, 708, 823, 690, 791, 278, 917, 463, 711, 849, 92, 82, 450, 512, 310, 713, 11, 721, 236, 172, 950, 147, 782, 322, 363, 189, 961, 497, 430, 887, 426, 862                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A, B   |
| AK-47           | Case Hardened | Blue Gem T4 | 770, 648, 28, 575, 73, 798, 557, 627, 532, 541, 935, 453, 479, 872, 522, 525, 664, 622, 494, 344, 965, 775, 847, 209, 689, 306, 803, 169, 577, 381, 878, 2, 888, 526, 879, 126, 605, 468, 269, 891, 481, 985, 715, 248, 456, 420, 681, 32, 397, 493, 788, 256, 470, 418, 927, 182, 178, 685, 407, 507, 65, 200, 694, 922, 795, 809, 296, 842, 194, 431, 341, 447, 130, 205, 428, 230, 458, 1000, 242, 34, 325, 724                                                                                                                                                                                                                                                                                                                                   | A, B   |
| Five-SeveN      | Case Hardened | Blue Gem T1 | 278, 690, 868, 363, 670, 768                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | A, B   |
| Five-SeveN      | Case Hardened | Blue Gem T2 | 823, 321, 879, 770, 555, 661, 387, 13, 905, 927, 844, 126, 103, 955, 434, 557, 468, 151, 872, 344, 273, 592, 396                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | A, B   |
| Five-SeveN      | Case Hardened | Blue Gem T3 | 325, 381, 888, 532, 795, 724, 632, 187, 526, 685, 689, 902, 828, 791, 935, 628, 112, 577, 809, 428, 168, 497, 179, 447, 174, 430, 180, 429, 627, 512, 426, 985, 14, 262, 887, 648, 948, 61, 969, 862, 849, 922, 4, 874, 215, 456, 189, 413, 383, 715, 750, 414, 700, 333                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | A, B   |
| Five-SeveN      | Case Hardened | Blue Gem T4 | 702, 989, 833, 575, 200, 28, 101, 878, 961, 236, 499, 442, 733, 122, 208, 450, 470, 525, 853, 235, 286, 643, 149, 81, 571, 760, 242, 782, 172, 453, 310, 645, 169, 713, 970, 658, 630, 463, 749, 322, 182, 407, 372, 877, 647, 121, 547, 720, 214, 515, 979, 29, 358, 67, 500, 635, 398, 136, 889, 924, 753, 975, 436, 74, 319, 838, 147, 159, 612, 249, 87, 743, 528, 349, 316, 531, 921, 203, 839, 588, 148, 631, 558, 938, 814, 261, 55, 9, 92, 638, 841, 371, 854, 797, 788, 681, 389, 642, 667, 598, 508, 198, 193, 397, 846, 390, 459, 466, 808, 82, 227, 209, 137, 723, 332, 919, 843, 964, 589                                                                                                                                               | A, B   |
| MAC-10          | Case Hardened | Blue Gem T1 | 667, 114, 406, 18, 546, 587, 222, 95, 239, 898, 315                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | A, B   |
| MAC-10          | Case Hardened | Blue Gem T2 | 503, 959, 924, 29, 147, 414, 311, 195, 328, 652, 251, 570, 379, 964, 400, 598, 199, 807, 885, 788, 475, 899, 285, 889, 6, 972, 358, 381, 182, 345, 629, 292, 80, 144                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | A, B   |
| MAC-10          | Case Hardened | Blue Gem T3 | 34, 831, 808, 346, 41, 295, 811, 208, 309, 644, 436, 933, 108, 464, 657, 58, 72, 705, 960, 528, 858, 376, 378, 561, 19, 119, 553, 944, 241, 801, 153, 76, 523, 501, 313, 566, 349, 871, 458, 214, 525, 880, 699, 602, 669, 369, 138, 748, 402, 390, 434, 835, 579, 633, 720, 111, 127, 604, 473, 156, 107, 658, 457, 8, 242, 10, 190, 707, 573, 185, 716, 502, 735, 117, 453, 255, 399, 751, 881, 424, 403                                                                                                                                                                                                                                                                                                                                           | A, B   |
| MAC-10          | Case Hardened | Blue Gem T4 | 203, 839, 867, 721, 141, 679, 280, 741, 430, 220, 507, 714, 866, 979, 88, 753, 306, 283, 440, 768, 293, 704, 793, 173, 586, 372, 877, 332, 316, 923, 990, 612, 164, 159, 22, 13, 356, 837, 103, 958, 206, 128, 24, 623, 709, 314, 577, 451, 442, 617, 615, 806, 819, 533, 500, 560, 513, 804, 518, 785, 445, 425, 897, 342, 398, 61, 273, 456, 931, 32, 116, 282, 176, 59, 299, 618, 764, 838, 630, 928, 829, 191, 531, 443, 613, 256, 264, 275, 250, 367, 253, 830, 180, 792, 421, 455, 429, 466, 163, 489, 715, 373, 56, 52, 847, 919, 27, 632, 279, 904, 441, 162, 894, 499, 362, 655, 78, 859, 269, 873, 672, 569, 198, 968, 746, 67, 7, 462, 703, 506, 640, 136, 922, 143, 995, 650, 118, 926, 982, 583, 747, 710, 917, 778, 749, 135, 371, 913 | A, B   |
| Karambit        | Case Hardened | Blue Gem T1 | 387, 442, 269, 321, 73, 955, 853, 902, 507, 776                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | B      |
| Karambit        | Case Hardened | Blue Gem T2 | 905, 698, 670, 130, 375, 664, 828, 74, 282, 453, 868, 377, 891, 798, 341, 541, 713, 661, 494, 4, 182, 823, 273, 838, 917, 82, 721, 510, 809, 470, 179                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | B      |
| Karambit        | Case Hardened | Blue Gem T3 | 262, 322, 30, 256, 139, 782, 989, 888, 11, 844, 92, 919, 112, 770, 330, 463, 306, 34, 429, 965, 811, 522, 803, 20, 575, 638, 914, 580, 236, 310, 916, 515, 631, 407, 371, 841, 555, 711, 632, 398, 598, 420, 283, 856, 202                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | B      |
| Karambit        | Case Hardened | Blue Gem T4 | 25, 38, 335, 694, 424, 852, 849, 152, 727, 468, 106, 265, 194, 961, 138, 708, 942, 323, 325, 652, 749, 622, 334, 187, 974, 615, 405, 499, 432, 450, 643, 800, 381, 509, 426, 244, 935, 793, 913, 185, 945, 116, 434, 695, 151, 32, 177, 103, 588, 797, 401, 879, 839, 28, 497, 690, 363, 689, 875, 278, 775, 418, 259, 284, 595, 490, 286, 928, 985, 655, 953, 791                                                                                                                                                                                                                                                                                                                                                                                   | B      |
| M9 Bayonet      | Case Hardened | Blue Gem T1 | 601, 417                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | B      |
| M9 Bayonet      | Case Hardened | Blue Gem T2 | 58, 503, 523, 406, 349, 403                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | B      |
| M9 Bayonet      | Case Hardened | Blue Gem T3 | 239, 107, 150, 897, 837, 715, 345, 224, 346, 281, 915, 430, 610, 202, 698, 585, 750, 59, 449, 959, 113                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | B      |
| M9 Bayonet      | Case Hardened | Blue Gem T4 | 533, 336, 41, 210, 355, 177, 679, 243, 634, 887, 628, 288, 400, 859, 681, 867, 550, 880, 169, 525, 759, 904, 613, 546, 811, 269, 564, 293, 924, 475, 117, 885, 835, 393, 4, 88, 351, 229, 447, 157, 955, 556, 735, 204, 315, 166, 138, 356, 675, 91, 67, 156, 954, 968, 821, 553, 286, 783, 170, 328, 445, 808, 570, 933, 878, 946, 441, 588, 496, 632, 866, 187, 167, 871, 969, 103, 794, 646, 366, 176, 108, 295, 493, 372, 64, 529, 262, 124                                                                                                                                                                                                                                                                                                      | B      |
| Butterfly Knife | Case Hardened | Blue Gem T1 | 182, 652, 398, 838, 29, 494                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | B      |
| Butterfly Knife | Case Hardened | Blue Gem T2 | 371, 881, 721, 638, 283, 330, 868, 891, 917, 749, 839, 214, 147, 919, 73                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | B      |
| Butterfly Knife | Case Hardened | Blue Gem T3 | 798, 358, 664, 424, 618, 458, 928, 858, 130, 112, 629, 782, 902, 809, 713, 306, 720, 964, 457, 702, 510, 407, 92, 965, 924, 913, 694, 61, 776, 853, 74, 522, 256, 488, 703, 194, 248, 499, 108, 282, 411, 811, 803, 335                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | B      |
| Butterfly Knife | Case Hardened | Blue Gem T4 | 34, 770, 768, 72, 27, 453, 885, 788, 699, 989, 547, 528, 631, 208, 414, 445, 808, 332, 612, 466, 598, 630, 322, 375, 880, 38, 893, 916, 842, 741, 841, 898, 269, 854, 846, 273, 18, 575, 717, 905, 255, 844, 464, 823, 262, 658, 30, 191, 341, 377, 43, 10, 188, 420, 401, 513, 56, 671, 153, 642, 507, 116, 633, 884, 139, 505, 515, 67, 11, 42, 311, 976, 321, 426, 907, 801, 98, 111, 901, 442, 826, 236, 906, 927, 799, 974                                                                                                                                                                                                                                                                                                                      | B      |
| Skeleton Knife  | Case Hardened | Blue Gem T1 | 403, 456, 169, 681, 316, 577, 58                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | B      |
| Skeleton Knife  | Case Hardened | Blue Gem T2 | 704, 55, 281, 922, 668, 449, 556, 351, 447, 583, 262, 180, 880, 210, 345, 850                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | B      |
| Skeleton Knife  | Case Hardened | Blue Gem T3 | 634, 601, 496, 170, 915, 585, 916, 67, 628, 383, 239, 698, 372, 533, 336, 588, 442, 202, 837, 166, 116, 700, 954, 187, 797, 429, 632, 529, 516, 157, 547, 14, 294, 103, 525, 624, 503                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | B      |
| Skeleton Knife  | Case Hardened | Blue Gem T4 | 269, 393, 288, 430, 374, 669, 507, 887, 179, 828, 867, 812, 162, 959, 941, 10, 853, 387, 820, 299, 640, 818, 902, 776, 606, 417, 872, 91, 680, 955, 537, 286, 176, 693, 107, 899, 13, 203, 719, 151, 88, 879, 821, 519, 298, 222, 349, 212, 227, 715, 750, 325, 84, 805, 504, 235, 807, 241, 740, 878, 619, 292, 910, 689, 675, 334, 866, 651                                                                                                                                                                                                                                                                                                                                                                                                        | B      |
| Talon Knife     | Case Hardened | Blue Gem T1 | 55, 923, 241, 602, 899, 316, 180, 222, 528, 10, 837                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | B      |
| Talon Knife     | Case Hardened | Blue Gem T2 | 185, 3, 14, 80, 114, 351, 866, 311, 176, 170, 199, 805, 819, 299, 357, 56, 609, 501, 707, 468, 657, 379, 365, 345, 583, 283, 807, 506, 576, 116, 570                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | B      |
| Talon Knife     | Case Hardened | Blue Gem T3 | 873, 95, 203, 891, 367, 19, 533, 941, 693, 473, 374, 658, 18, 111, 976, 130, 137, 291, 516, 456, 621, 186, 505, 669, 660, 883, 599, 328, 749, 488, 491, 815, 761, 798, 960, 58, 46, 830                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | B      |
| Talon Knife     | Case Hardened | Blue Gem T4 | 618, 917, 481, 292, 881, 598, 547, 633, 76, 496, 838, 557, 730, 890, 347, 411, 933, 72, 77, 959, 313, 507, 88, 115, 70, 497, 188, 381, 191, 606, 168, 293, 577, 255, 704, 668, 342, 404, 458, 820, 431, 607, 504, 702, 403, 640, 503, 391, 138, 447, 446, 835, 383, 59, 67, 372, 280, 248, 821, 100, 956, 218, 75, 681, 927, 729, 780, 157                                                                                                                                                                                                                                                                                                                                                                                                           | B      |
| Bayonet         | Case Hardened | Blue Gem T1 | 555, 592, 670, 151, 179                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | B      |
| Bayonet         | Case Hardened | Blue Gem T2 | 695, 955, 321, 661, 228, 969, 828, 168, 209, 387                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | B      |
| Bayonet         | Case Hardened | Blue Gem T3 | 760, 868, 905, 844, 750, 103, 325, 922, 137, 996, 617, 512, 363, 13, 823, 733, 532, 678, 894, 82, 791, 202, 797, 790, 887, 493, 4, 112, 537, 710, 872, 430, 281, 715                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | B      |
| Bayonet         | Case Hardened | Blue Gem T4 | 429, 526, 169, 259, 888, 479, 632, 189, 879, 689, 602, 770, 28, 624, 227, 360, 759, 352, 481, 577, 681, 690, 850, 434, 324, 456, 278, 869, 349, 235, 628, 207, 355, 226, 557, 2, 310, 880, 878, 497, 450, 847, 704, 462, 961, 443, 950, 126, 523, 935, 575, 849, 978, 641, 74, 627, 775, 426, 968, 648, 344, 381, 795, 685, 768, 927, 807, 874, 862, 172, 403, 290, 782, 442, 139, 599, 81, 65, 428, 525, 147, 698, 895, 236, 956, 243, 468, 892, 94, 724, 396, 948, 108, 985, 277, 520, 200, 288, 180, 467, 187, 296, 622, 447, 306, 397, 149, 14, 286, 604, 463, 492, 708, 101, 178, 645, 124, 322, 261, 237, 702, 92, 241, 389, 679, 225, 48, 788, 333, 721, 215, 713, 814, 970, 93, 923, 588, 519, 669, 265, 410, 453                            | B      |
| Kukri Knife     | Case Hardened | Blue Gem T1 | 494, 770, 575, 652, 618, 917, 844, 112, 891, 838, 868                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | A      |
| Kukri Knife     | Case Hardened | Blue Gem T2 | 283, 130, 721, 468, 330, 510, 798, 702, 841, 664, 629, 371, 182, 38, 881, 631, 638, 61                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | A      |
| Kukri Knife     | Case Hardened | Blue Gem T3 | 985, 811, 808, 989, 488, 334, 823, 643, 426, 282, 73, 694, 547, 916, 858, 749, 854, 630, 499, 375, 256, 442, 961, 116, 919, 306, 902, 335, 853, 522, 776, 411, 92, 809, 262, 612, 885, 505, 398, 528, 194, 576, 248, 711, 883, 768, 708, 34, 414, 347, 657, 14, 713, 74, 698, 453, 273, 29, 788                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A      |
| Kukri Knife     | Case Hardened | Blue Gem T4 | 803, 89, 188, 782, 457, 497, 269, 322, 964, 965, 175, 176, 321, 236, 108, 515, 98, 658, 56, 905, 470, 907, 310, 556, 214, 860, 20, 27, 622, 445, 976, 134, 72, 927, 875, 4, 387, 616, 852, 429, 828, 177, 341, 753, 557, 147, 458, 507, 311, 849, 816, 953, 633, 153, 800, 955, 109, 866, 191, 899, 541, 888, 609, 42, 846, 924, 935, 106, 598, 263, 55, 509, 914, 682, 25, 775, 637, 670, 358, 958, 741, 942, 57, 243, 381, 138, 245, 642, 397, 820, 801, 513, 208, 542, 780, 563, 596, 179, 80, 377, 11, 395                                                                                                                                                                                                                                       | A      |

### Blue gems, best tier only

| Weapon         | Finish        | Pattern     | Seeds                                                               | Source |
| -------------- | ------------- | ----------- | ------------------------------------------------------------------- | ------ |
| Flip Knife     | Case Hardened | Blue Gem T1 | 670, 321, 151, 592, 661, 555                                        | B      |
| Stiletto Knife | Case Hardened | Blue Gem T1 | 182, 713, 494                                                       | B      |
| Survival Knife | Case Hardened | Blue Gem T1 | 403, 456, 169, 681, 316, 577, 281, 704, 58                          | B      |
| Ursus Knife    | Case Hardened | Blue Gem T1 | 494, 770, 618, 575, 652, 112                                        | B      |
| Nomad Knife    | Case Hardened | Blue Gem T1 | 456, 577, 169, 681, 55, 403, 922, 704, 316, 850, 628, 187, 447      | B      |
| Paracord Knife | Case Hardened | Blue Gem T1 | 403, 316, 456, 58, 681, 577, 169                                    | B      |
| Huntsman Knife | Case Hardened | Blue Gem T1 | 618, 652, 721, 29                                                   | B      |
| Classic Knife  | Case Hardened | Blue Gem T1 | 403, 58, 681, 169, 456, 601, 316, 577                               | B      |
| Bowie Knife    | Case Hardened | Blue Gem T1 | 182, 398                                                            | B      |
| Falchion Knife | Case Hardened | Blue Gem T1 | 494, 838, 638, 891, 371, 917, 868, 283, 112, 398, 130, 182, 749     | B      |
| Gut Knife      | Case Hardened | Blue Gem T1 | 567, 962, 125, 60                                                   | B      |
| Shadow Daggers | Case Hardened | Blue Gem T1 | 56, 505, 866, 417, 609                                              | B      |
| Navaja Knife   | Case Hardened | Blue Gem T1 | 398, 407, 838, 371, 182, 839, 638, 720, 74, 273, 749, 919, 713, 401 | B      |
| Hydra Gloves   | Case Hardened | Blue Gem T1 | 71, 221, 310, 392, 399, 505, 632, 773, 829, 900, 941                | B      |

Another guide says the Hydra Gloves have no true blue gem. The first two or three seeds of each row are also the best ones in source A.

### Gold gems

| Weapon          | Finish        | Pattern                                  | Seeds         | Source |
| --------------- | ------------- | ---------------------------------------- | ------------- | ------ |
| Navaja Knife    | Case Hardened | Gold Gem                                 | 36            | A      |
| Falchion Knife  | Case Hardened | Gold Gem                                 | 926, 279, 386 | A      |
| Bowie Knife     | Case Hardened | Gold Gem                                 | 113, 599      | A      |
| Gut Knife       | Case Hardened | Gold Gem                                 | 837           | A      |
| Classic Knife   | Case Hardened | Gold Gem                                 | 943, 527      | A      |
| Flip Knife      | Case Hardened | Gold Gem                                 | 731           | A      |
| Huntsman Knife  | Case Hardened | Gold Gem                                 | 759, 41       | A      |
| Survival Knife  | Case Hardened | Gold Gem                                 | 927, 159      | A      |
| Paracord Knife  | Case Hardened | Gold Gem                                 | 521           | A      |
| Ursus Knife     | Case Hardened | Gold Gem                                 | 425           | A      |
| Nomad Knife     | Case Hardened | Gold Gem                                 | 39, 912       | A      |
| Stiletto Knife  | Case Hardened | Gold Gem                                 | 268, 895      | A      |
| Bayonet         | Case Hardened | Gold Gem                                 | 395, 848, 359 | A      |
| Talon Knife     | Case Hardened | Gold Gem, clean play side, no blue       | 834, 993      | A      |
| Talon Knife     | Case Hardened | Gold Gem, brightest gold, may have blue  | 757, 852, 802 | A      |
| Talon Knife     | Case Hardened | Gold Gem, double-sided gold              | 895, 119      | A      |
| Skeleton Knife  | Case Hardened | Gold Gem                                 | 914, 943      | A      |
| M9 Bayonet      | Case Hardened | Gold Gem                                 | 739, 787, 471 | A      |
| Karambit        | Case Hardened | Gold Gem, brightest gold, may have blue  | 896, 231      | A      |
| Karambit        | Case Hardened | Gold Gem, cleanest, no blue, duller gold | 939, 388      | A      |
| Butterfly Knife | Case Hardened | Gold Gem                                 | 75, 599       | A      |
| AK-47           | Case Hardened | Gold Gem                                 | 784, 219      | C      |

## 8. Heat Treated

**Checked:** 2026-12-29 04:28 UTC.

The same idea as Case Hardened, with blue, purple and gold. CSGOEmpire sends `blue_percentage` for both weapons.

| Weapon       | Finish       | Pattern                  | Seeds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Source        |
| ------------ | ------------ | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Desert Eagle | Heat Treated | Max Blue, T1             | 490                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | D             |
| Desert Eagle | Heat Treated | High Blue, T2            | 16, 48, 66, 67, 69, 96, 111, 117, 148, 159, 259, 263, 273, 297, 308, 321, 324, 341, 347, 370, 426, 461, 482, 517, 530, 567, 587, 674, 695, 704, 723, 764, 772, 781, 790, 792, 843, 880, 885, 904, 948, 990                                                                                                                                                                                                                                                                                                                                                                                                              | D             |
| Desert Eagle | Heat Treated | Mid Blue, T3             | 109, 116, 134, 158, 168, 225, 288, 338, 354, 356, 365, 386, 406, 433, 441, 483, 537, 542, 592, 607, 611, 651, 668, 673, 696, 701, 730, 743, 820, 846, 856, 857, 870, 876, 882, 898, 900, 925, 942, 946, 951, 953, 970, 998                                                                                                                                                                                                                                                                                                                                                                                              | D             |
| Desert Eagle | Heat Treated | Purple & Pink Galaxy, T4 | 29, 31, 33, 34, 40, 43, 49, 53, 56, 60, 68, 85, 92, 97, 113, 118, 122, 130, 138, 142, 147, 149, 153, 156, 172, 187, 190, 203, 240, 245, 257, 274, 281, 285, 307, 312, 314, 340, 345, 350, 353, 361, 366, 373, 407, 411, 414, 430, 437, 440, 452, 453, 460, 462, 471, 472, 475, 477, 480, 486, 496, 501, 513, 515, 521, 523, 528, 545, 546, 550, 565, 570, 576, 584, 585, 586, 591, 595, 603, 605, 613, 614, 616, 617, 622, 659, 664, 683, 685, 690, 715, 737, 741, 755, 759, 762, 766, 786, 794, 804, 806, 821, 823, 825, 827, 831, 848, 867, 875, 889, 891, 915, 916, 927, 928, 936, 940, 956, 958, 960, 961, 971, 989 | D             |
| Desert Eagle | Heat Treated | Full Gold, T5            | 4, 6, 14, 24, 37, 74, 78, 79, 80, 87, 102, 103, 124, 132, 135, 144, 167, 177, 180, 181, 182, 184, 205, 243, 247, 248, 252, 256, 264, 269, 270, 277, 289, 292, 301, 323, 325, 334, 360, 362, 367, 374, 382, 392, 403, 428, 432, 443, 446, 466, 491, 492, 495, 505, 511, 527, 549, 555, 558, 564, 568, 577, 594, 604, 608, 623, 624, 629, 637, 638, 645, 646, 686, 692, 733, 735, 738, 746, 783, 798, 802, 803, 813, 837, 868, 887, 903, 907, 911, 914, 921, 923, 945, 986, 994                                                                                                                                           | D             |
| Five-SeveN   | Heat Treated | Blue Gem T1              | 904, 148, 704                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | search result |

## 9. Crimson Web

**Checked:** 2026-12-29 04:28 UTC.

What counts is how many **whole webs** are on the playside and how centred they are. Low float matters a lot too.

- **Crimson Web exists on:** Bayonet, Bowie Knife, Butterfly Knife, CZ75-Auto, Classic Knife, Desert Eagle, Falchion Knife, Flip Knife, Gut Knife, Huntsman Knife, Karambit, Kukri Knife, M9 Bayonet, Navaja Knife, Nomad Knife, Paracord Knife, R8 Revolver, SCAR-20, Shadow Daggers, Skeleton Knife, Specialist Gloves, Stiletto Knife, Survival Knife, Talon Knife, Ursus Knife.

| Weapon         | Finish      | Pattern                                             | Seeds                                                                                                                                                                                                                                                                       | Source |
| -------------- | ----------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Karambit       | Crimson Web | T1, web center in the middle of the blade           | 10, 21, 59, 60, 86, 92, 112, 148, 162, 172, 189, 235, 251, 257, 309, 310, 324, 334, 377, 390, 411, 453, 460, 461, 515, 526, 532, 571, 629, 689, 779, 786, 803, 813, 842, 904, 911, 958, 964, 977, 983                                                                       | E      |
| Karambit       | Crimson Web | T2, center a bit off-center                         | 16, 17, 19, 22, 30, 32, 40, 43, 48, 52, 54, 113, 117, 123, 125, 133, 215, 231, 233, 242, 245, 379, 388, 397, 412, 421, 423, 464, 485, 506, 520, 544, 550, 614, 619, 627, 662, 687, 699, 716, 718, 723, 724, 740, 746, 815, 818, 821, 832, 914, 932, 934, 940, 948, 962, 965 | E      |
| Karambit       | Crimson Web | T3, center near the edge, only half the web visible | 3, 5, 20, 33, 41, 44, 46, 55, 57, 70, 85, 99, 107, 110, 111, 246, 252, 255, 263, 266, 273, 275, 281, 284, 288, 498, 501, 503, 504, 511, 512, 513, 886                                                                                                                       | E      |
| Any            | Crimson Web | No web at all                                       | 597                                                                                                                                                                                                                                                                         | E      |
| M9 Bayonet     | Crimson Web | Triple web T1                                       | 72, 13, 375, 646, 944, 114, 513, 857, 718, 297                                                                                                                                                                                                                              | F      |
| M9 Bayonet     | Crimson Web | Three webs                                          | 333, 411, 469, 553, 651                                                                                                                                                                                                                                                     | E      |
| Bayonet        | Crimson Web | Three webs                                          | 130, 147, 347, 451, 489                                                                                                                                                                                                                                                     | E      |
| Classic Knife  | Crimson Web | Three webs                                          | 107, 847                                                                                                                                                                                                                                                                    | E      |
| Huntsman Knife | Crimson Web | Three webs                                          | 169, 532, 934                                                                                                                                                                                                                                                               | E      |
| Bowie Knife    | Crimson Web | Three webs                                          | 353, 624                                                                                                                                                                                                                                                                    | E      |
| Ursus Knife    | Crimson Web | Three webs                                          | 35                                                                                                                                                                                                                                                                          | E      |
| Gut Knife      | Crimson Web | Three webs                                          | 100, 163, 339, 359, 765                                                                                                                                                                                                                                                     | E      |

Source E doesn't say clearly which knife its three tiers are for; they are mostly about the Karambit, whose 41 T1 seeds match the number given by source F. For the M9 Bayonet, E and F name different seeds: trust F, which other guides repeat.

## 10. Slaughter

**Checked:** 2026-12-29 04:28 UTC.

A clear shape centred on the playside is worth more: **diamond**, **heart**, **angel or phoenix**, **dog bone**. We found no seed list; it changes with each knife.

- **Slaughter exists on:** Bayonet, Bowie Knife, Butterfly Knife, Classic Knife, Falchion Knife, Flip Knife, Gut Knife, Hand Wraps, Huntsman Knife, Karambit, Kukri Knife, M9 Bayonet, Navaja Knife, Nomad Knife, Paracord Knife, Shadow Daggers, Skeleton Knife, Stiletto Knife, Survival Knife, Talon Knife, Ursus Knife.

## 11. Characters and drawings in a special position

**Checked:** 2026-12-29 04:28 UTC.

### AWP | PAW

| Weapon | Finish | Pattern           | Seeds                                                                                                                                                                    | Source |
| ------ | ------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| AWP    | PAW    | Gold Cat T1       | 41, 350                                                                                                                                                                  | A      |
| AWP    | PAW    | Gold Cat T2       | 19, 35, 177, 531, 581, 624, 644, 675, 744                                                                                                                                | A      |
| AWP    | PAW    | Gold Cat T3       | 138, 192, 304, 321, 368, 393, 480, 493, 565, 741, 802, 807, 895, 919, 999                                                                                                | A      |
| AWP    | PAW    | Gold Grenade T1   | 429, 926, 954                                                                                                                                                            | A      |
| AWP    | PAW    | Gold Grenade T2   | 3, 4, 26, 38, 53, 63, 73, 78, 103, 122, 156, 158, 163, 182, 186, 216, 232, 234, 247, 270, 279, 307, 334, 347, 411, 430, 463, 467, 575, 749, 819, 891, 917, 952, 957, 961 | A      |
| AWP    | PAW    | Gas Mask T1       | 29, 97, 685, 900                                                                                                                                                         | A      |
| AWP    | PAW    | Gas Mask T2       | 62, 75, 120                                                                                                                                                              | A      |
| AWP    | PAW    | Gas Mask T3       | 2, 32, 209, 291, 294, 458, 492, 566, 647, 916, 992                                                                                                                       | A      |
| AWP    | PAW    | Gold Cat Knife T1 | 212, 628, 737                                                                                                                                                            | A      |
| AWP    | PAW    | Gold Cat Knife T2 | 84, 339, 366, 472, 859, 864                                                                                                                                              | A      |
| AWP    | PAW    | Gold Cat Knife T3 | 319, 322, 114, 396, 509, 559, 804, 830, 977, 406                                                                                                                         | A      |
| AWP    | PAW    | Stoner Cat T1     | 420, 788                                                                                                                                                                 | A      |
| AWP    | PAW    | Stoner Cat T2     | 187, 306                                                                                                                                                                 | A      |

### Glock-18 | Moonrise

The white star. Some sites call the "front" group "centred", so check the picture.

| Weapon   | Finish   | Pattern     | Seeds                                                          | Source |
| -------- | -------- | ----------- | -------------------------------------------------------------- | ------ |
| Glock-18 | Moonrise | Center Star | 58, 59, 66, 90, 102, 224, 601, 628, 694, 706, 837, 864         | A      |
| Glock-18 | Moonrise | Front Star  | 19, 109, 142, 165, 194, 237, 302, 403, 475, 487, 509, 800, 958 | A      |
| Glock-18 | Moonrise | Back Star   | 31, 38, 95, 121, 281, 355, 385, 484, 617, 630, 667, 737, 913   | A      |

### Five-SeveN | Kami

| Weapon     | Finish | Pattern                           | Seeds         | Source        |
| ---------- | ------ | --------------------------------- | ------------- | ------------- |
| Five-SeveN | Kami   | Explicit drawing, the most wanted | 909, 590, 662 | search result |
| Five-SeveN | Kami   | Happy face                        | 537           | search result |
| Five-SeveN | Kami   | Alien                             | 411           | search result |

### Desert Eagle | Emerald Jörmungandr

| Weapon       | Finish              | Pattern                                                            | Seeds                                  | Source |
| ------------ | ------------------- | ------------------------------------------------------------------ | -------------------------------------- | ------ |
| Desert Eagle | Emerald Jörmungandr | Tip Snake T1: serpent head on the tip                              | 966, 725, 222, 221, 712, 301, 808, 847 | A      |
| Desert Eagle | Emerald Jörmungandr | Tip Snake T2                                                       | 452, 970, 947, 967, 814, 609, 200, 713 | A      |
| Desert Eagle | Emerald Jörmungandr | Tip Snake T3                                                       | 988, 653, 46, 618, 745                 | A      |
| Desert Eagle | Emerald Jörmungandr | Grip Snake T1: serpent head on the grip                            | 239, 757                               | A      |
| Desert Eagle | Emerald Jörmungandr | Grip Snake T2                                                      | 707, 457, 337, 852, 189                | A      |
| Desert Eagle | Emerald Jörmungandr | Grip Snake T3                                                      | 94, 341, 367, 54, 8, 408               | A      |
| Desert Eagle | Emerald Jörmungandr | Sticker Snake T1: serpent heads in the best sticker spot           | 21, 772, 166, 854, 23, 259, 774        | A      |
| Desert Eagle | Emerald Jörmungandr | Sticker Snake T2                                                   | 784, 541, 323, 890, 935, 526, 662      | A      |
| Desert Eagle | Emerald Jörmungandr | Sticker Snake T3                                                   | 231, 70, 738, 140, 172, 596            | A      |
| Desert Eagle | Emerald Jörmungandr | 2 Snakes T1: two serpent heads on the gun                          | 691, 351, 378                          | A      |
| Desert Eagle | Emerald Jörmungandr | 2 Snakes T2                                                        | 741, 617, 564, 256, 723                | A      |
| Desert Eagle | Emerald Jörmungandr | 2 Snakes T3                                                        | 689, 631, 393, 428                     | A      |
| Desert Eagle | Emerald Jörmungandr | 3 Snakes T1: three serpent heads on the gun                        | 377, 150, 401, 793, 822                | A      |
| Desert Eagle | Emerald Jörmungandr | 3 Snakes T2                                                        | 380, 315, 235, 282                     | A      |
| Desert Eagle | Emerald Jörmungandr | 3 Snakes T3                                                        | 580, 400, 812                          | A      |
| Desert Eagle | Emerald Jörmungandr | Back Snake T1: serpent heads at the rear near the hammer, mirrored | 251, 838, 127, 525, 381, 887           | A      |
| Desert Eagle | Emerald Jörmungandr | Back Snake T2                                                      | 549, 717, 91, 125                      | A      |
| Desert Eagle | Emerald Jörmungandr | Back Snake T3                                                      | 35, 292, 799, 513, 273                 | A      |
| Desert Eagle | Emerald Jörmungandr | Hammer Snake T1: serpent heads on the hammer                       | 58, 467, 626                           | A      |
| Desert Eagle | Emerald Jörmungandr | Hammer Snake T2                                                    | 954, 348, 390                          | A      |
| Desert Eagle | Emerald Jörmungandr | Hammer Snake T3                                                    | 957, 952, 26, 291                      | A      |
| Desert Eagle | Emerald Jörmungandr | Hammer Heart: tiny upside-down heart on the back of the hammer     | 34                                     | A      |

### MP5-SD | Lab Rats

Most rats are white: the red one is wanted.

| Weapon | Finish   | Pattern                                                                 | Seeds                                                                               | Source |
| ------ | -------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------ |
| MP5-SD | Lab Rats | Rat Handguard: red rat on the handguard                                 | 514, 510, 55, 570, 835, 777, 404, 552, 990, 939, 361, 572, 771                      | A      |
| MP5-SD | Lab Rats | Rat Over Trigger: single red rat above the trigger                      | 625, 450, 471, 640, 736, 44, 343                                                    | A      |
| MP5-SD | Lab Rats | Rat Silencer: red rat on the barrel                                     | 133, 297, 479, 979, 927, 590, 616, 174, 554, 424, 689, 845, 310                     | A      |
| MP5-SD | Lab Rats | Rat Left Guard: red rat on the left handguard, seen only when inspected | 104, 66, 255, 558, 706, 298, 119, 899, 519, 379                                     | A      |
| MP5-SD | Lab Rats | Mama Handguard: large red rat covering the handguard                    | 952, 182, 360, 234, 463, 103, 467, 773, 334, 546, 577, 598, 403, 605, 447, 124, 115 | A      |
| MP5-SD | Lab Rats | Mama Silencer: large red rat on the silencer                            | 135, 984, 409, 87, 320, 913, 194, 694, 95, 983, 758                                 | A      |
| MP5-SD | Lab Rats | Red Fade: red-tinted mice across most of the weapon                     | 59, 237, 462, 797, 859, 212, 800, 864, 369, 740, 446                                | A      |

### MAC-10 | Arabesque Mosaic

New in 2026. The drawing on the body or stock decides.

| Weapon | Finish           | Pattern                                       | Seeds                                                                                                            | Source |
| ------ | ---------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------ |
| MAC-10 | Arabesque Mosaic | Moon T1                                       | 52, 221, 521, 609, 661, 713, 765, 791, 817, 869, 892, 921                                                        | G      |
| MAC-10 | Arabesque Mosaic | Moon T2                                       | 157, 160, 189, 303, 327, 420, 453, 505, 532, 557, 587, 721, 723, 840, 847, 907, 941, 949, 944, 848, 588, 497, 43 | G      |
| MAC-10 | Arabesque Mosaic | Moon T3                                       | 15, 184, 208, 250, 285, 373, 400, 466, 473, 612, 689, 703, 714, 736, 754, 788, 814, 918, 947, 960, 963, 970      | G      |
| MAC-10 | Arabesque Mosaic | Pyramid T1                                    | 88, 91, 103, 124, 319, 383, 460, 508, 624, 756, 836, 867, 954                                                    | G      |
| MAC-10 | Arabesque Mosaic | Pyramid T2                                    | 35, 99, 126, 446, 538, 602, 620, 735, 819, 829, 922, 936                                                         | G      |
| MAC-10 | Arabesque Mosaic | Pyramid and Sun T1                            | 86, 94, 108, 345, 362, 368, 391, 447, 468, 535, 547, 795, 961                                                    | G      |
| MAC-10 | Arabesque Mosaic | Pyramid and Sun T2                            | 3, 100, 275, 393, 436, 474, 582, 648, 670, 702, 807, 987, 962                                                    | G      |
| MAC-10 | Arabesque Mosaic | Small Pyramid T1                              | 229, 266, 347, 615, 675, 700, 292, 360, 565                                                                      | G      |
| MAC-10 | Arabesque Mosaic | Sun T1                                        | 107, 125, 251, 263, 419, 425, 432, 511, 731, 759, 831, 849                                                       | G      |
| MAC-10 | Arabesque Mosaic | Sun T2                                        | 278, 410, 429, 534, 603, 690, 692, 846, 972, 209, 312, 331, 353, 564, 584, 715, 870, 915, 946, 959               | G      |
| MAC-10 | Arabesque Mosaic | Tower T1, Group A                             | 18, 71, 155, 213, 306, 330, 452, 561, 611, 965, 979                                                              | G      |
| MAC-10 | Arabesque Mosaic | Tower T1, Group B                             | 28, 68, 180, 370, 399, 618, 635, 808                                                                             | G      |
| MAC-10 | Arabesque Mosaic | Moon and Tower T1                             | 2, 74, 129, 133, 274, 297, 301, 328, 408, 412, 764, 871, 996                                                     | G      |
| MAC-10 | Arabesque Mosaic | Sun and Moon on the body side (not the stock) | 62, 106, 120, 136, 151, 249, 265, 272, 340, 380, 423, 458, 647, 763, 820, 876                                    | G      |

### AWP | POP AWP

| Weapon | Finish  | Pattern                                              | Seeds                                                      | Source |
| ------ | ------- | ---------------------------------------------------- | ---------------------------------------------------------- | ------ |
| AWP    | POP AWP | Max White T1: mostly white coverage                  | 87, 911, 636, 651, 910                                     | A      |
| AWP    | POP AWP | Max White T2                                         | 856, 914, 834, 205                                         | A      |
| AWP    | POP AWP | Max White T3                                         | 925, 712, 46, 422, 824                                     | A      |
| AWP    | POP AWP | Word in a grey circle T1                             | 340, 48, 5, 16, 770, 972                                   | A      |
| AWP    | POP AWP | Word in a grey circle T2                             | 578, 728, 764, 213, 858, 281, 994, 112                     | A      |
| AWP    | POP AWP | Word in a grey circle T3                             | 125, 876, 632, 766, 14, 60                                 | A      |
| AWP    | POP AWP | Letters on white Body                                | 382, 191, 666, 946, 518, 703, 751, 827                     | A      |
| AWP    | POP AWP | Letters on white Stock                               | 141, 73, 798, 136, 103, 324, 478, 943                      | A      |
| AWP    | POP AWP | Text on black Body                                   | 807, 111, 376, 211, 597, 224, 289, 70, 901, 223            | A      |
| AWP    | POP AWP | Text on black Stock                                  | 179, 955, 513, 893, 906, 257, 379, 586, 762, 145, 871, 255 | A      |
| AWP    | POP AWP | Double Text on black                                 | 41, 897, 961, 575, 468, 639, 936, 396                      | A      |
| AWP    | POP AWP | Checkerboard T1: small squares in a checkerboard     | 873, 780, 493, 545, 931, 761, 412, 457, 8                  | A      |
| AWP    | POP AWP | Checkerboard T2                                      | 930, 909, 593, 705, 448, 958, 736, 150                     | A      |
| AWP    | POP AWP | Checkerboard T3                                      | 590, 337, 454, 452, 988, 966, 216                          | A      |
| AWP    | POP AWP | Circle T1: semicircle near the scope                 | 517, 389, 566, 993, 261, 81                                | A      |
| AWP    | POP AWP | Circle T2                                            | 837, 510, 862, 829                                         | A      |
| AWP    | POP AWP | Circle T3                                            | 654, 458, 533, 878                                         | A      |
| AWP    | POP AWP | Curved Rainbow T1: stripes bent into a curve         | 403, 602, 805, 809, 473                                    | A      |
| AWP    | POP AWP | Curved Rainbow T2                                    | 354, 941, 656, 614, 252, 976                               | A      |
| AWP    | POP AWP | Curved Rainbow T3                                    | 631, 332, 465, 971, 393, 372                               | A      |
| AWP    | POP AWP | Straight Rainbow: straight band of rainbow stripes   | 960, 431, 491, 904, 514                                    | A      |
| AWP    | POP AWP | Picasso: loosely cubist                              | 344, 126, 146, 230, 649, 607, 621                          | A      |
| AWP    | POP AWP | Vertical Art T1: mostly vertical layout              | 763, 93, 326, 520, 341, 348, 292, 380                      | A      |
| AWP    | POP AWP | Vertical Art T2                                      | 521, 742, 714, 428, 147, 793, 832, 874, 356                | A      |
| AWP    | POP AWP | Vertical Art T3                                      | 664, 494, 975, 653                                         | A      |
| AWP    | POP AWP | Red Sus: among Us-style figures on the strap area    | 206, 826, 373, 866                                         | A      |
| AWP    | POP AWP | Blue Sus: among Us-style figures on the strap area   | 951                                                        | A      |
| AWP    | POP AWP | Purple Sus: among Us-style figures on the strap area | 209                                                        | A      |
| AWP    | POP AWP | White Sus: among Us-style figures on the strap area  | 747, 825, 201, 981, 266, 378, 845                          | A      |

### XM1014 | XOXO

| Weapon | Finish | Pattern                                             | Seeds                   | Source |
| ------ | ------ | --------------------------------------------------- | ----------------------- | ------ |
| XM1014 | XOXO   | Skull T1: full skull in sunglasses and mohawk       | 178, 579, 766           | A      |
| XM1014 | XOXO   | Skull T2                                            | 818, 135, 225, 547, 864 | A      |
| XM1014 | XOXO   | Skull T3                                            | 7, 526, 546, 573, 307   | A      |
| XM1014 | XOXO   | Mohawk T1: complete mohawk shown                    | 289, 737, 519, 475      | A      |
| XM1014 | XOXO   | Mohawk T2                                           | 311, 617                | A      |
| XM1014 | XOXO   | Mohawk T3                                           | 784, 935                | A      |
| XM1014 | XOXO   | XXX T1: bold purple XXX on blue                     | 394, 31, 511, 814, 684  | A      |
| XM1014 | XOXO   | XXX T2                                              | 532, 702, 713, 791      | A      |
| XM1014 | XOXO   | XXX T3                                              | 471, 736, 798, 497      | A      |
| XM1014 | XOXO   | Cyan Glyph T1: many purple symbols on cyan          | 242, 970, 398, 623, 755 | A      |
| XM1014 | XOXO   | Cyan Glyph T2                                       | 476, 244, 267           | A      |
| XM1014 | XOXO   | Cyan Glyph T3                                       | 171, 166, 567, 942, 806 | A      |
| XM1014 | XOXO   | Pink Mesh T1: fully bright pink receiver            | 443, 372, 218, 16, 51   | A      |
| XM1014 | XOXO   | Pink Mesh T2                                        | 282, 255, 220, 977, 569 | A      |
| XM1014 | XOXO   | Pink Mesh T3                                        | 711, 81, 730, 313, 280  | A      |
| XM1014 | XOXO   | Black Smiley T1: clear smiley with black SMILE text | 637, 110, 549, 498      | A      |
| XM1014 | XOXO   | Black Smiley T2                                     | 541, 645, 467, 773      | A      |
| XM1014 | XOXO   | Black Smiley T3                                     | 316, 395, 42, 234, 422  | A      |
| XM1014 | XOXO   | Pink Smiley T1: full pink graffiti smiley           | 643, 65, 326            | A      |
| XM1014 | XOXO   | Pink Smiley T2                                      | 833, 659                | A      |
| XM1014 | XOXO   | Pink Smiley T3                                      | 323                     | A      |
| XM1014 | XOXO   | Burn It Down T1: phrase visible                     | 320, 369                | A      |
| XM1014 | XOXO   | Burn It Down T2                                     | 822, 357, 345           | A      |
| XM1014 | XOXO   | Live Your Life T1: phrase visible                   | 992, 764, 347, 94, 301  | A      |
| XM1014 | XOXO   | Live Your Life T2                                   | 83, 492, 19             | A      |
| XM1014 | XOXO   | Live Your Life T3                                   | 841, 111, 740, 575, 107 | A      |
| XM1014 | XOXO   | Life: lIFE text visible                             | 200, 896, 509           | A      |
| XM1014 | XOXO   | Yeah Right T1: phrase clearly visible               | 775, 652, 919           | A      |
| XM1014 | XOXO   | Yeah Right T2                                       | 235, 328                | A      |
| XM1014 | XOXO   | Yeah Right T3                                       | 250, 99                 | A      |
| XM1014 | XOXO   | Black Sign T1: black box with SA mid-receiver       | 330, 204, 733           | A      |
| XM1014 | XOXO   | Black Sign T2                                       | 593, 4                  | A      |
| XM1014 | XOXO   | Black Sign T3                                       | 636, 726                | A      |
| XM1014 | XOXO   | Orange Sign T1: orange box with SA mid-receiver     | 626, 522                | A      |
| XM1014 | XOXO   | Orange Sign T2                                      | 654, 512                | A      |
| XM1014 | XOXO   | Pink & Blue T1                                      | 66, 274, 671, 393, 606  | A      |
| XM1014 | XOXO   | Pink & Blue T2                                      | 142, 237, 112, 68       | A      |
| XM1014 | XOXO   | Pink & Blue T3                                      | 494, 975, 415           | A      |
| XM1014 | XOXO   | Pink & Yellow T1                                    | 618, 915, 1, 873        | A      |
| XM1014 | XOXO   | Pink & Yellow T2                                    | 763, 34, 401, 781, 61   | A      |
| XM1014 | XOXO   | Pink & Yellow T3                                    | 885, 820, 306, 801, 160 | A      |
| XM1014 | XOXO   | COX: pink graffiti COX                              | 558, 948                | A      |
| XM1014 | XOXO   | TOX: pink graffiti TOX                              | 701                     | A      |
| XM1014 | XOXO   | JVC: pink graffiti JVC                              | 101, 560                | A      |
| XM1014 | XOXO   | PUNK: pink graffiti PUNK                            | 708, 926, 352, 697      | A      |
| XM1014 | XOXO   | W: pink graffiti W                                  | 792, 723, 373, 297      | A      |
| XM1014 | XOXO   | SMILE: black SMILE lettering                        | 631, 463, 413           | A      |

## 12. Dominant colours

**Checked:** 2026-12-29 04:28 UTC.

| Weapon     | Finish               | Pattern                                                | Seeds                                                                  | Source        |
| ---------- | -------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------- | ------------- |
| Galil AR   | Sandstorm            | Max Purple: mostly purple                              | 583, 761, 739, 178                                                     | A             |
| Galil AR   | Sandstorm            | Max White: mostly white                                | 555, 449, 873, 352                                                     | A             |
| Galil AR   | Sandstorm            | Max Tan: maximum tan coloring                          | 786, 783, 774                                                          | A             |
| AWP        | Electric Hive        | Max Blue (blue hives): honeycomb grid fully blue       | 273, 436, 902, 23, 853, 262, 185, 598, 851, 385, 138                   | A             |
| AWP        | Electric Hive        | Max Orange (orange hives): honeycomb grid fully orange | 253, 54, 767, 611, 697, 42, 894, 354, 835, 117, 540, 384, 143, 96, 376 | A             |
| Five-SeveN | Berries And Cherries | Max red, about 85%                                     | 182                                                                    | search result |
| Five-SeveN | Berries And Cherries | Max blue, about 90%                                    | 449                                                                    | search result |
| Five-SeveN | Neon Kimono          | Max green                                              | 452                                                                    | search result |
| Five-SeveN | Neon Kimono          | Max white                                              | 442                                                                    | search result |

Without a seed list: **Glock-18 | Grinder** ("full black") and **P250 | Crimson Kimono** and its relatives.

## 13. Gloves

**Checked:** 2026-12-29 04:28 UTC.

| Weapon            | Finish         | Pattern                                 | Seeds                                                                                                                                                                                                                                                                                                                          | Source        |
| ----------------- | -------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| Specialist Gloves | Crimson Kimono | Max Red T1                              | 458, 515, 559, 560, 684, 692, 699, 932                                                                                                                                                                                                                                                                                         | A             |
| Specialist Gloves | Crimson Kimono | Max Red T2                              | 6, 79, 80, 115, 208, 215, 241, 290, 330, 385, 402, 491, 498, 698, 721, 753, 841, 842, 866, 958, 968                                                                                                                                                                                                                            | A             |
| Specialist Gloves | Crimson Kimono | Max Red T3                              | 26, 37, 52, 81, 91, 92, 102, 129, 130, 147, 152, 155, 182, 183, 184, 205, 209, 224, 232, 233, 285, 305, 317, 329, 357, 394, 447, 467, 497, 516, 576, 587, 591, 592, 655, 656, 679, 731, 875, 881, 891, 892, 916, 930, 931, 952, 953, 954, 957, 973                                                                             | A             |
| Specialist Gloves | Crimson Kimono | Max Red T4                              | 1, 2, 3, 32, 36, 45, 62, 67, 71, 78, 90, 101, 122, 123, 151, 161, 162, 185, 228, 237, 257, 279, 288, 306, 307, 333, 334, 335, 347, 410, 440, 441, 442, 461, 462, 463, 556, 575, 577, 590, 601, 602, 613, 647, 657, 658, 732, 742, 748, 789, 797, 845, 914, 915, 923, 924, 925, 955, 956, 979, 985, 996                         | A             |
| Specialist Gloves | Crimson Kimono | Max Red T5                              | 24, 25, 47, 68, 72, 121, 164, 167, 168, 186, 187, 207, 212, 236, 250, 251, 260, 269, 280, 289, 324, 325, 339, 348, 365, 381, 397, 466, 485, 527, 545, 553, 598, 646, 663, 680, 686, 709, 715, 718, 726, 727, 728, 749, 754, 788, 848, 885, 893, 906, 926, 933, 937, 940, 945, 976, 977, 978, 995                               | A             |
| Specialist Gloves | Crimson Kimono | Max Gray                                | 705, 777, 990, 713, 896, 738, 298, 118, 221, 771, 292, 295, 117, 127, 230, 313, 361, 417, 760, 786, 795, 850, 879, 989, 197, 449, 583, 812, 813, 817, 921                                                                                                                                                                      | A             |
| Specialist Gloves | Blackbook      | Double D                                | 30, 79, 394                                                                                                                                                                                                                                                                                                                    | H             |
| Specialist Gloves | Blackbook      | Right Hand D                            | 586, 116, 44, 48, 184, 323, 393, 609, 932                                                                                                                                                                                                                                                                                      | H             |
| Specialist Gloves | Blackbook      | Left Hand D                             | 21, 106, 311, 860, 979                                                                                                                                                                                                                                                                                                         | H             |
| Specialist Gloves | Blackbook      | Right Hand Ski Mask                     | 43, 95, 93, 998                                                                                                                                                                                                                                                                                                                | H             |
| Specialist Gloves | Blackbook      | Left Hand Ski Mask                      | 12, 103                                                                                                                                                                                                                                                                                                                        | H             |
| Specialist Gloves | Blackbook      | Ski Mask + D Combos                     | 530, 44, 184, 210                                                                                                                                                                                                                                                                                                              | H             |
| Specialist Gloves | Blackbook      | Double Pistol                           | 990, 85, 989                                                                                                                                                                                                                                                                                                                   | H             |
| Specialist Gloves | Blackbook      | Right Hand Pistol                       | 1, 8, 26, 51, 54, 59, 975, 957                                                                                                                                                                                                                                                                                                 | H             |
| Specialist Gloves | Blackbook      | Left Hand Pistol                        | 2, 60, 62, 90, 97, 996                                                                                                                                                                                                                                                                                                         | H             |
| Specialist Gloves | Blackbook      | Pistol + D                              | 491                                                                                                                                                                                                                                                                                                                            | H             |
| Specialist Gloves | Blackbook      | Double DED                              | 14, 35, 50                                                                                                                                                                                                                                                                                                                     | H             |
| Specialist Gloves | Blackbook      | Right Hand DED                          | 4                                                                                                                                                                                                                                                                                                                              | H             |
| Specialist Gloves | Blackbook      | Left Hand DED                           | 2, 994                                                                                                                                                                                                                                                                                                                         | H             |
| Specialist Gloves | Blackbook      | DED + D Combos                          | 539, 48, 393                                                                                                                                                                                                                                                                                                                   | H             |
| Specialist Gloves | Blackbook      | Double Star                             | 2                                                                                                                                                                                                                                                                                                                              | H             |
| Sport Gloves      | Occult         | Tier 1 Illuminati                       | 901, 141, 746, 775, 800, 767, 310, 798, 307, 954, 955, 140, 170, 799, 105, 801, 227, 466, 450, 319, 32, 480, 528, 958, 320, 538, 266, 198                                                                                                                                                                                      | H             |
| Sport Gloves      | Occult         | Tier 2 Illuminati                       | 7, 39, 77, 82, 84, 85, 92, 96, 135, 152, 174, 181, 203, 263, 272, 278, 279, 313, 343, 344, 385, 386, 398, 399, 410, 441, 451, 452, 453, 454, 491, 492, 493, 494, 542, 567, 586, 613, 681, 745, 747, 749, 756, 836, 846, 854, 861, 868, 925, 933, 944, 981                                                                      | H             |
| Sport Gloves      | Occult         | Tier 1 Double Snake                     | 977, 665, 655, 576, 87, 523, 522, 503, 754, 617, 592, 645, 644, 941, 231, 985, 946, 507, 652, 249, 806, 404, 378, 863, 80, 329, 230, 864, 79                                                                                                                                                                                   | H             |
| Sport Gloves      | Occult         | Tier 2 Double Snake                     | 45, 131, 163, 212, 216, 219, 275, 276, 281, 305, 330, 331, 365, 373, 401, 403, 406, 417, 428, 435, 436, 438, 439, 463, 468, 483, 501, 530, 552, 557, 563, 564, 565, 584, 607, 626, 632, 638, 659, 700, 726, 751, 773, 787, 788, 789, 807, 812, 816, 823, 829, 834, 848, 856, 872, 876, 893, 908, 915, 923, 947, 968            | H             |
| Sport Gloves      | Occult         | Combination (Illuminati + Double Snake) | 42, 280, 512, 534                                                                                                                                                                                                                                                                                                              | H             |
| Sport Gloves      | Ultra Violent  | Tier 1 Blue, Max Blue                   | 344, 764, 542, 657, 579, 203, 455, 133, 118, 61, 536, 519, 117                                                                                                                                                                                                                                                                 | H             |
| Sport Gloves      | Ultra Violent  | Tier 2 Blue, Max Blue                   | 888, 2, 715, 287, 367, 137, 865, 634, 761, 976, 202, 660, 315, 240, 489, 522, 593, 252, 633, 893, 942, 184, 523, 884, 235, 632, 62, 556, 429, 331, 148, 172, 132, 150, 576, 330, 923, 941, 403, 231, 592, 557, 402, 683, 281, 483, 436, 249, 332, 435, 792, 80, 834, 659, 237, 826, 940, 110, 628, 418, 823, 24, 428, 219, 434 | H             |
| Sport Gloves      | Ultra Violent  | Tier 1 Purple, Max Purple               | 665, 503, 45, 0, 908, 655, 644, 606, 346, 607, 445, 654, 946, 305, 891, 163, 565, 947, 872, 372, 564, 726, 546, 811                                                                                                                                                                                                            | H             |
| Sport Gloves      | Ultra Violent  | Tier 2 Purple, Max Purple               | 653, 778, 51, 907, 691, 472, 912, 758, 618, 978, 574, 186, 838, 844, 317, 796, 464, 52, 409, 759, 446, 349, 972, 156, 973, 394, 100, 733, 641, 471, 351, 727, 328, 526, 53, 730, 873, 126, 874, 177, 863, 663, 508, 192                                                                                                        | H             |
| Driver Gloves     | Wave Chaser    | High Tier, full dragon                  | 860, 263, 534, 271, 316, 258, 485, 204                                                                                                                                                                                                                                                                                         | H             |
| Driver Gloves     | Wave Chaser    | Tier 1, full dragon                     | 298, 652, 305, 582, 489, 179, 480, 65, 487, 146, 147, 18, 64, 257, 5, 6, 32, 343, 486, 365, 465, 279, 192, 12, 389, 671, 281, 282, 295, 313, 459, 158                                                                                                                                                                          | H             |
| Driver Gloves     | Wave Chaser    | Tier 2, full dragon                     | 9, 17, 26, 45, 50, 54, 122, 124, 156, 157, 161, 162, 163, 175, 182, 186, 195, 202, 215, 219, 226, 236, 256, 272, 280, 283, 284, 285, 291, 294, 312, 315, 325, 342, 344, 356, 387, 388, 389, 395, 404, 413, 416, 430, 431, 443, 460, 466, 488, 501, 572, 623, 644, 645, 672                                                     | H             |
| Specialist Gloves | Cloud Chaser   | Tier 1, two dragons                     | 551, 146, 320, 104, 552, 602, 898, 354, 935, 698, 113                                                                                                                                                                                                                                                                          | H             |
| Specialist Gloves | Cloud Chaser   | Tier 2, two dragons                     | 6, 977, 934, 156, 973, 19, 172, 349, 350, 194, 71, 306, 474, 36, 305, 473, 304, 511, 301                                                                                                                                                                                                                                       | H             |
| Sport Gloves      | Pandora's Box  | Tier 1, fewest scratches in Well-Worn   | 0, 10, 32, 38, 109, 163, 170, 187, 212, 225, 258, 275, 295, 303, 331, 343, 346, 396, 408, 409, 422, 425, 444, 449, 464, 477, 478, 490, 492, 559, 568, 571, 581, 591, 602, 720, 853, 901, 908, 949, 957, 972, 978, 999                                                                                                          | H             |
| Sport Gloves      | Pandora's Box  | Tier 2, fewest scratches in Well-Worn   | 1, 22, 73, 77, 90, 100, 139, 147, 156, 161, 214, 274, 290, 321, 335, 338, 348, 350, 392, 404, 418, 437, 462, 467, 468, 491, 493, 530, 610, 617, 638, 650, 679, 698, 700, 709, 711, 719, 761, 775, 782, 823, 859, 868, 872, 893, 895, 902, 920, 926, 938, 948, 960, 968, 977, 982                                               | H             |
| Sport Gloves      | Pandora's Box  | Tier 3, fewest scratches in Well-Worn   | 28, 72, 75, 95, 101, 179, 201, 245, 320, 326, 344, 351, 356, 357, 363, 394, 401, 411, 424, 471, 533, 534, 535, 543, 547, 564, 597, 612, 628, 632, 660, 680, 706, 751, 752, 777, 802, 824, 845, 846, 892, 935, 976                                                                                                              | H             |
| Hand Wraps        | Overprint      | Polygon T1                              | 427, 806, 641, 544, 64, 671, 341, 611, 807, 564, 810                                                                                                                                                                                                                                                                           | A             |
| Hand Wraps        | Overprint      | Polygon T2                              | 133, 251, 945, 602, 924, 937, 788, 33, 187, 815, 367, 623, 919                                                                                                                                                                                                                                                                 | A             |
| Hand Wraps        | Overprint      | Polygon T3                              | 869, 877, 789, 148, 348, 224, 675                                                                                                                                                                                                                                                                                              | A             |
| Hand Wraps        | Overprint      | Arrow T1                                | 679, 892, 122, 307, 162, 308, 52, 891, 658                                                                                                                                                                                                                                                                                     | A             |
| Hand Wraps        | Overprint      | Arrow T2                                | 92, 462, 441, 183, 954, 161                                                                                                                                                                                                                                                                                                    | A             |
| Hand Wraps        | Overprint      | Arrow T3                                | 37, 875, 81, 916, 288, 402, 463, 71, 182, 952, 841, 237, 289                                                                                                                                                                                                                                                                   | A             |
| Hand Wraps        | Overprint      | Polygon & Arrow                         | 25, 42, 53, 63, 163, 192, 303, 309, 381, 428, 429, 485, 494, 517, 545, 590, 715, 733, 805, 819, 843, 887, 975                                                                                                                                                                                                                  | A             |
| Hand Wraps        | Overprint      | Flower                                  | 60, 117, 118, 127, 196, 197, 292, 295, 313, 361, 362, 774, 786, 850, 857, 879                                                                                                                                                                                                                                                  | A             |
| Sport Gloves      | Big Game       | Most orange                             | 580, 705, 921                                                                                                                                                                                                                                                                                                                  | search result |

"Great Wave" gloves also have a guide in source H, but that name isn't in our catalog data, so they were left out until confirmed.

## 14. Charms

**Checked:** 2026-12-29 04:28 UTC.

A charm's pattern goes from 0 to 100,000, and most change colour with it. CSGOEmpire sends charms (`keychains`) with some items.

| Charm         | Rare numbers | Look                        |
| ------------- | ------------ | --------------------------- |
| Diamond Dog   | 2807, 98880  | iridescent; white           |
| Baby Karat T  | 97660        | gold                        |
| Baby Karat CT | 92432        | gold                        |
| Hot Howl      | 1120         | "flaming"; a single source  |
| Semi-Precious | 11285        | emerald                     |
| Lil' Monster  | 38, 99205    | red tongue; blue and purple |

These come from search results only, because the guides refused to open.

## 15. Doubts and gaps

**Checked:** 2026-12-29 04:28 UTC.

- **Seed numbering:** a few sites count from 1 instead of 0, so a list can be one number off. Compare one known seed first.
- **Not found:** Slaughter seeds, Tricolor, Galil AR | Phoenix Blacklight, Five-SeveN Heat Treated beyond the top three, Acid and Amber Fade, and lower tiers of the "best tier only" knives.
- **Disagreements:** Desert Eagle Heat Treated 880 was T1 in an older guide and is T2 here; two sites with other Fire & Ice lists were ignored, because two others match exactly.
- **Newer skins:** besides Arabesque Mosaic, we found no trustworthy seed list for 2026 releases.
- **Source A** was read through a summary of long pages. Its lists that also exist in B matched completely; its other lists have a single reading.
- Matching lists may have a common origin, so a match proves the copy, not the ranking.

## 16. Sources

| Letter        | Source                                                                                                                                                           | Used for                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| A             | [csgoskins.gg blog](https://csgoskins.gg/blog), 2023 to 2024                                                                                                     | Fire & Ice, blue and gold gems, PAW, Moonrise, POP AWP, XOXO, Jörmungandr, Lab Rats, Sandstorm, Electric Hive, Crimson Kimono, Overprint |
| B             | [skinsbook.com blue gems](https://skinsbook.com/blog/cs2-blue-gem-patterns/), November 2026, and [Marble Fade](https://skinsbook.com/blog/karambit-marble-fade/) | blue gems, Fire & Ice                                                                                                                    |
| C             | [csdb.gg pattern database](https://csdb.gg/pattern-database/)                                                                                                    | AK-47 gold gems, Butterfly Fade                                                                                                          |
| D             | [cubeskins.club](https://cubeskins.club/en/blog/tiers/desert-eagle-heat-treated), October 2026                                                                   | Desert Eagle Heat Treated                                                                                                                |
| E             | [profilerr.net](https://profilerr.net/cs2-crimson-web-patterns/), April 2025                                                                                     | Crimson Web                                                                                                                              |
| F             | [steamdb.com patterns](https://steamdb.com/en/skins/cs2/patterns), July 2026                                                                                     | M9 Bayonet Crimson Web                                                                                                                   |
| G             | [white.market](https://white.market/blog/skins/mac-10-arabesque-mosaic-pattern-guide-every-rare-seed-explained-cs2-2026), 2026                                   | Arabesque Mosaic                                                                                                                         |
| H             | [skincasereviewer.com](https://skincasereviewer.com/blog), April to November 2026                                                                                | gloves                                                                                                                                   |
| search result | Short extracts of web search results, not opened                                                                                                                 | marked rows and charms                                                                                                                   |
| —             | [ByMykel CSGO-API](https://github.com/ByMykel/CSGO-API)                                                                                                          | weapons of each finish, paint indexes                                                                                                    |
