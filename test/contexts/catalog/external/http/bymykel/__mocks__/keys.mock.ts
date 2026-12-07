import type { ByMykelKey } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-key";
import type { GetKeys } from "@/contexts/catalog/infrastructure/http/bymykel/get-keys";

export const csgoCaseKey = {
    id: "key-1203",
    name: "CS:GO Case Key",
    description:
        "This key will open any Valve Series Weapon Case. Non-Valve Series cases (e.g. eSports Case) require their own key to open.",
    def_index: "1203",
    crates: [
        {
            id: "crate-4001",
            name: "CS:GO Weapon Case",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bji61XxRCKg0MSz_nUDvPb-OPFvdKTFDzbAkbp16bY5Gn6wkx9ysj7Xntf9IC6WZgA-Sswnnj45WXo",
        },
    ],
    market_hash_name: "CS:GO Case Key",
    marketable: true,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJG51EejH-HRwtquO0SU5EVwy4zx8xe1EU_3yZfj_HEM7POoOfI0IvOQXzWRkesg5rc_HyzqlkR_5GrRw92obzvJOU2RiCYH",
    original: { item_name: "#CSGO_Tool_WeaponCase_Key", image_inventory: "econ/tools/weapon_case_key" },
} satisfies ByMykelKey;

export const keyNotTradable = {
    id: "key-1384",
    name: "Shattered Web Case Key",
    description: "This key only opens Shattered Web cases",
    def_index: "1384",
    crates: [
        {
            id: "crate-4620",
            name: "Shattered Web Case",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bj35VTqVBP4io_fr3EVvKD6MKU_cKPKXWHFxLkls7FsSnDqwUl_sWTczoqheHifbwMmD5F1RvlK7Ec_KL6Q_A",
        },
    ],
    market_hash_name: null,
    marketable: false,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJG51EejH_XGwt6kCnCS_Gl2-4r5_1fuVQTOzMWuriFe6qX4P6A7daCXVz7BkLkl4bYxHn-1kEl_5m_Uy4v8eHuTOw8mWIwwG7BMCWiOJg",
    original: { item_name: "#CSGO_crate_key_community_23", image_inventory: "econ/tools/crate_key_community_23" },
} satisfies ByMykelKey;

export const keys = (): GetKeys.Response => [csgoCaseKey, keyNotTradable].map((entry) => structuredClone(entry));
