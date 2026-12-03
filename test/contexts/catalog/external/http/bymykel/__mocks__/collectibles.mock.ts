import type { ByMykelCollectible } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-collectible";
import type { GetCollectibles } from "@/contexts/catalog/infrastructure/http/bymykel/get-collectibles";

export const paybackPass = {
    id: "collectible-1000",
    name: "Operation Payback Pass",
    description:
        "The Operation Payback event ran from April 25th to September 2nd, 2013 and rewarded community map makers with over $180,000. This pass no longer grants access…",
    def_index: "1000",
    rarity: { id: "rarity_common", name: "Base Grade", color: "#b0c3d9" },
    type: "Operation Pass",
    genuine: false,
    market_hash_name: "Operation Payback Pass",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai2l-lQ8ndwMWvJjSU6lt44Yn9_kDYUgjhjpny6R1L7uG9JqVoIqXBCDPJlrcm5rlrGnixx09352iBm9v9eHuTP1AhD8ciRrQKthem0oqwRNsC8zE",
    original: {
        item_name: "#CSGO_Ticket_CommunitySeasonOneSpring2013",
        image_inventory: "econ/status_icons/community_support_pass",
    },
} satisfies ByMykelCollectible;

export const collectibleNotTradable = {
    id: "collectible-874",
    name: "5 Year Veteran Coin",
    description: "Has been a member of the Counter-Strike community for over 5 years.",
    def_index: "874",
    rarity: { id: "rarity_ancient", name: "Extraordinary", color: "#eb4b4b" },
    type: null,
    genuine: false,
    market_hash_name: null,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai2l-lQ8ndwMWvJjTC_FN05oT741epGR73mMHmpXEO7aT2bfE9I_KVCDTGx7gj4LE5F3iykU504TvVnN7_JWXXMFEPozcG1w",
    original: { item_name: "#CSGO_CollectibleCoin_FiveYearService", image_inventory: "econ/status_icons/5yearcoin" },
} satisfies ByMykelCollectible;

export const collectibles = (): GetCollectibles.Response =>
    [paybackPass, collectibleNotTradable].map((entry) => structuredClone(entry));
