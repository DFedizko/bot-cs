import type { ByMykelMusicKit } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-music-kit";
import type { GetMusicKits } from "@/contexts/catalog/infrastructure/http/bymykel/get-music-kits";

export const crimsonAssault = {
    id: "music_kit-3",
    name: "Music Kit | Daniel Sadowski, Crimson Assault",
    description:
        "This Music Kit will replace all of the music in the game and is shareable with anyone you are playing with. It also includes an MVP Anthem that plays for…",
    def_index: "3",
    rarity: { id: "rarity_rare", name: "High Grade", color: "#4b69ff" },
    market_hash_name: "Music Kit | Daniel Sadowski, Crimson Assault",
    exclusive: false,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIijyEKzb_3d19nuMXqZ7FN554bw5U70ShTOzseu_HBZ6aurOvI5cPWSXGOSw-gjtLE4GHCxwktx6jjVw4msJHzGaQIgAowwG7B47VZqDQ",
    original: { name: "danielsadowski_01", image_inventory: "econ/music_kits/danielsadowski_01" },
} satisfies ByMykelMusicKit;

export const stattrakCrimsonAssault = {
    id: "music_kit-3_st",
    name: "StatTrak™ Music Kit | Daniel Sadowski, Crimson Assault",
    description:
        "<span style='color:#99ccff;'>This item features StatTrak™ technology, which tracks certain statistics when equipped by its owner.</span><br/><br/><span…",
    def_index: "3",
    rarity: { id: "rarity_rare", name: "High Grade", color: "#4b69ff" },
    market_hash_name: "StatTrak™ Music Kit | Daniel Sadowski, Crimson Assault",
    exclusive: false,
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIijyEKzb_3d19nuMXqZ7FN554bw5U70ShTOzseu_HBZ6aurOvI5cPWSXGOSw-gjtLE4GHCxwktx6jjVw4msJHzGaQIgAowwG7B47VZqDQ",
    original: { name: "danielsadowski_01", image_inventory: "econ/music_kits/danielsadowski_01" },
} satisfies ByMykelMusicKit;

export const musicKitNotTradable = {
    id: "music_kit-1",
    name: "Valve, Counter-Strike 2",
    description:
        "This Music Kit will replace all of the music in the game and is shareable with anyone you are playing with. It also includes an MVP Anthem that plays for…",
    def_index: "1",
    rarity: { id: "rarity_rare", name: "High Grade", color: "#4b69ff" },
    market_hash_name: null,
    exclusive: false,
    image: "https://cdn.steamstatic.com/apps/730/icons/econ/music_kits/valve_cs2_01.6958879a95853a86e8fbaebc9efe4518712cb3f9.png",
    original: { name: "valve_cs2_01", image_inventory: "econ/music_kits/valve_cs2_01" },
} satisfies ByMykelMusicKit;

export const musicKits = (): GetMusicKits.Response =>
    [crimsonAssault, stattrakCrimsonAssault, musicKitNotTradable].map((entry) => structuredClone(entry));
