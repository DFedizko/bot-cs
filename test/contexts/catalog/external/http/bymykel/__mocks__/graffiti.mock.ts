import type { ByMykelGraffiti } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-graffiti";
import type { GetGraffiti } from "@/contexts/catalog/infrastructure/http/bymykel/get-graffiti";

export const graffitiBloodBoiler = {
    id: "graffiti-1653",
    name: "Sealed Graffiti | Blood Boiler",
    description:
        "This is a sealed container of a graffiti pattern. Once this graffiti pattern is unsealed, it will provide you with enough charges to apply the graffiti pattern…",
    def_index: "1653",
    tint: null,
    rarity: { id: "rarity_legendary", name: "Exotic", color: "#d32ce6" },
    crates: [
        {
            id: "crate-4234",
            name: "Community Graffiti Box 1",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bjn-kvmWCLhn5XrwiFU4v-7Zq15Oc_CQD7Jkb9y5OVvG3rrk0omsWyBnNz7dXKUPwYmCcZ4RbRbuhK_k9XiMur8p1uJr5B9Bsg",
        },
    ],
    market_hash_name: "Sealed Graffiti | Blood Boiler",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjMmuOHaC619h7bj540G3EFLzkpnv-R1Z4PuibbYjIqbBDGPGl7p147k-Sn_lxR5z5mXVmdn4J3yXO1MmX5AhE7UNtkW9m8qnab0X0Kv8Bg",
    original: { name: "spray_blood_boiler", image_inventory: "econ/stickers/community_mix01/blood_boiler" },
} satisfies ByMykelGraffiti;

export const graffitiXAxesBrickRed = {
    id: "graffiti-1697_1",
    name: "Sealed Graffiti | X-Axes (Brick Red)",
    description:
        "This is a sealed container of a graffiti pattern. Once this graffiti pattern is unsealed, it will provide you with enough charges to apply the graffiti pattern…",
    def_index: "1697",
    color_index: 1,
    tint: { id: "brick_red", name: "Brick Red", hex_color: "#874444" },
    rarity: { id: "rarity_common", name: "Base Grade", color: "#b0c3d9" },
    crates: [],
    market_hash_name: "Sealed Graffiti | X-Axes (Brick Red)",
    image: "https://community.akamai.steamstatic.com/economy/image/IzMF03bi9WpSBq-S-ekoE33L-iLqGFHVaU25ZzQNQcXdB2ozio1RrlIWFK3UfvMYB8UsvjiMXojflsZalyxSh31CIyHz2GZ-KuFpPsrTzBG0oPqID0v0ejjXPCTdUgprGbMPN2ve_GWg5LuRRDrOFOt_RApXf_NVoGFANciLakNr0YMKqDz2h0p6WBUnfspUfRq33n0DPaR4kHZGcZ9WSeyOA7c",
    original: { item_name: "#SprayKit_std_axes_crossed", image_inventory: "econ/stickers/default/axes_crossed_1" },
} satisfies ByMykelGraffiti;

export const graffitiNotTradable = {
    id: "graffiti-3560",
    name: "Sealed Graffiti | Astralis | Katowice 2019",
    description:
        "This is a sealed container of a graffiti pattern. Once this graffiti pattern is unsealed, it will provide you with enough charges to apply the graffiti pattern…",
    def_index: "3560",
    tint: null,
    rarity: { id: "rarity_rare", name: "High Grade", color: "#4b69ff" },
    crates: [],
    market_hash_name: null,
    image: "https://cdn.steamstatic.com/apps/730/icons/econ/stickers/katowice2019/astr_graffiti.a781508e6be33bd1c0146274c4316e8bd747428f.png",
    original: { name: "katowice2019_team_astr_graffiti", image_inventory: "econ/stickers/katowice2019/astr_graffiti" },
} satisfies ByMykelGraffiti;

export const graffiti = (): GetGraffiti.Response =>
    [graffitiBloodBoiler, graffitiXAxesBrickRed, graffitiNotTradable].map((entry) => structuredClone(entry));
