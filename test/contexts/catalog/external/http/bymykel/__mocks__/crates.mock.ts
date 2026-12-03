import type { ByMykelCrate } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-crate";
import type { GetCrates } from "@/contexts/catalog/infrastructure/http/bymykel/get-crates";

export const kilowattCase = {
    id: "crate-4904",
    name: "Kilowatt Case",
    description: null,
    def_index: "4904",
    type: "Case",
    first_sale_date: "2024-01-16",
    rarity: { id: "rarity_common", name: "Base Grade", color: "#b0c3d9" },
    contains: [
        {
            id: "skin-8d6879f0a2bc",
            name: "Dual Berettas | Hideout",
            rarity: { id: "rarity_rare_weapon", name: "Mil-Spec Grade", color: "#4b69ff" },
            paint_index: "1169",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIGz3UqlXOLrxM-vMGmW8VNxu5Dx60noTyL0kp_0-B1f-vOiV6ZoMvWHGmaD_uJzpOloQxa0hxQpjDGMnYftb3-WbQ92WcZ4EeFZs0TtxIfvZr_m7wXW2I0TySv93ywd5yxu5-0FAPE7uvqA-FxXgtE",
        },
    ],
    contains_rare: [
        {
            id: "skin-vanilla-weapon_knife_kukri",
            name: "★ Kukri Knife",
            rarity: { id: "rarity_ancient_weapon", name: "Covert", color: "#eb4b4b" },
            paint_index: null,
            phase: null,
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XuWbwcuyMESA4Fdl-4nnpU7iQA3-kKnr8ytd6s2lfa9_Kb6VXmPGwuogsbNvSyi3zR4jsTnQztyqdS6QP1IoXpoiEeAC5Be5l9CxKaq8sIvgdE5J",
        },
    ],
    market_hash_name: "Kilowatt Case",
    rental: true,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bj35VTqVBP4io_frnEVvqf_a6VoIfGSXz7Hlbwg57QwSS_mxhl15jiGyN37c3_GZw91W8BwRflK7EfKsa2sfw",
    model_player: "models/props/crates/csgo_drop_crate_community_33.vmdl",
    loot_list: {
        name: "★ Kukri Knife ★",
        footer: "or an Exceedingly Rare Kukri Knife!",
        image: "https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/weapon_cases/crate_community_33_rare_item_png.png",
    },
    original: { item_name: "#CSGO_crate_community_33", image_inventory: "econ/weapon_cases/crate_community_33" },
} satisfies ByMykelCrate;

export const austinInfernoPackage = {
    id: "crate-5120_highlight",
    name: "Austin 2025 Inferno Souvenir Highlight Package",
    description: null,
    def_index: "5120",
    type: "Souvenir Highlight",
    first_sale_date: null,
    rarity: { id: "rarity_common_highlight", name: "Highlight Base Grade", color: "#ffd7aa" },
    contains: [
        {
            id: "skin-e12f5d57ddbd",
            name: "UMP-45 | Mudder",
            rarity: { id: "rarity_common_weapon", name: "Consumer Grade", color: "#b0c3d9" },
            paint_index: "90",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIGz3UqlXOLrxM-vMGmW8VNxu5Dx60noTyLkk4a0qB1T9s2jZ7B5LPWXMXSRz-pJvOhuRz39wUR1sWqGm9v7IC_FPQclCJp5E-YD4Bbum9axM7_l4VCKi48Qy3793zQJsHiVhPnxlA",
        },
    ],
    contains_rare: [],
    market_hash_name: "Austin 2025 Inferno Souvenir Highlight Package",
    rental: false,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJG5zlm-UfvRzd6yenqC9gQlptK76UvmVRjOn4Pzr3IJus2-eqtgL8-XC1iZz-hzou9mAXixxUl3t2uAnIysdC2Ub1IoD8dxReAK40Ptl4K2MLzi5VPW3tlGzH_gznQeA9NN0rg",
    model_player: "models/props/crates/crate_aus2025_promo_de_inferno.vmdl",
    loot_list: null,
    original: {
        item_name: "#CSGO_crate_aus2025_promo_de_inferno",
        image_inventory: "econ/tournaments/aus2025/crate_aus2025_promo_de_inferno",
    },
} satisfies ByMykelCrate;

export const crateNotTradable = {
    id: "crate-4040",
    name: "Cologne 2026 Sticker Capsule",
    description: null,
    def_index: "4040",
    type: "Sticker Capsule",
    first_sale_date: null,
    rarity: { id: "rarity_common", name: "Base Grade", color: "#b0c3d9" },
    contains: [
        {
            id: "sticker-11235",
            name: "Vitality (Foil, Ranked) | Cologne 2026",
            rarity: { id: "rarity_mythical", name: "Remarkable", color: "#8847ff" },
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjMmuOXSQ61MnpNWipU_uVRzOjJfu9itV6M2oZ61hbvWSXDPImOwm57g6GCvrwx5-sGjdzY6gJH2RPVAnW8QjFOYC5kHsktT5d7S1Vh0FUTI",
        },
    ],
    contains_rare: [],
    market_hash_name: null,
    rental: false,
    image: "https://cdn.steamstatic.com/apps/730/icons/econ/tournaments/major_credits.0440b2be158a746c21af3d9b8893a2c1a4c1eb60.png",
    model_player: null,
    loot_list: null,
    original: {
        item_name: "#CSGO_crate_sticker_pack_cologne2026_all",
        image_inventory: "econ/tournaments/major_credits",
    },
} satisfies ByMykelCrate;

export const crates = (): GetCrates.Response =>
    [kilowattCase, austinInfernoPackage, crateNotTradable].map((entry) => structuredClone(entry));
