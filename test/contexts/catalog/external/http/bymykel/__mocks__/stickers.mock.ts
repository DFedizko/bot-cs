import type { ByMykelSticker } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-sticker";
import type { GetStickers } from "@/contexts/catalog/infrastructure/http/bymykel/get-stickers";

export const stickerCrownFoil = {
    id: "sticker-37",
    name: "Sticker | Crown (Foil)",
    description:
        "This sticker can be applied to any weapon you own and can be scraped to look more worn. You can scrape the same sticker multiple times, making it a bit more…",
    def_index: "37",
    rarity: { id: "rarity_legendary", name: "Exotic", color: "#d32ce6" },
    crates: [
        {
            id: "crate-4012",
            name: "Sticker Capsule 2",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bjn_lDkShjjoYbh_ikLvbz6Mac1c_SWCjaUk7tytblqTH3rwxki527Sw9j7c32XbQAhWMYlE7ENrFDmxQkjC0Ti",
        },
    ],
    collections: [],
    type: "Other",
    market_hash_name: "Sticker | Crown (Foil)",
    effect: "Foil",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1PHic4ERmpsj3-FbwTyL3kZ_ssycDt6v4PvU_dvTGDWGWl-xwtLZoS36ykB4ltTvXy42seS_EPFQpC8BuBbldJQkRI1c",
    original: { name: "std_crown_foil", image_inventory: "econ/stickers/stickers2/crown_foil" },
} satisfies ByMykelSticker;

export const stickerS1mpleGold = {
    id: "sticker-5131",
    name: "Sticker | s1mple (Gold) | Stockholm 2021",
    description:
        "<span style='color:#ffd700;'>This item commemorates the 2021 PGL Stockholm CS:GO Championship.</span><br/><br/> This sticker can be applied to any weapon you…",
    def_index: "5131",
    rarity: { id: "rarity_ancient", name: "Extraordinary", color: "#eb4b4b" },
    crates: [
        {
            id: "crate-4816",
            name: "Stockholm 2021 Champions Autograph Capsule",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bjn_lDkShjjoYbh_ilk_Oaha69lcqDBX1iX0-FjoN5qRyi-hRQovS7LyIyqeS2QbgUnCcBzQ7JesBjulofiMrjh71eLg9hEnH_-hi9Ivyk6tvFCD_TIPI341g",
        },
    ],
    collections: [],
    type: "Autograph",
    market_hash_name: "Sticker | s1mple (Gold) | Stockholm 2021",
    effect: "Gold",
    tournament: { id: 18, name: "2021 PGL Stockholm" },
    team: { id: 12, tag: "NAVI", geo: "CC", name: "Natus Vincere" },
    player: { id: 73936547, name: "s1mple", code: "s1mple", dob: "1997-10-02", geo: "UA" },
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1Onic7QQlpta7-VDgfg6gk4bs-B1c4P6qJv1seKHGWmPHwrYu4LcwH3nnlhx_t2jSnIr7dSmQa1JyX5RxR7QI5kOm0oqwa5pQJSY",
    original: { name: "stockh2021_signature_s1mple_gold", image_inventory: "econ/stickers/stockh2021/sig_s1mple_gold" },
} satisfies ByMykelSticker;

export const stickerNotTradable = {
    id: "sticker-1",
    name: "Sticker | Shooter",
    description:
        "<span style='color:#ffd700;'>This item commemorates the The 2013 DreamHack SteelSeries CS:GO Championship.</span><br/><br/> This sticker can be applied to any…",
    def_index: "1",
    rarity: { id: "rarity_default", name: "Default", color: "#ded6cc" },
    crates: [],
    collections: [],
    type: "Event",
    market_hash_name: null,
    effect: "Other",
    tournament: { id: 1, name: "2013 DreamHack Winter" },
    image: "https://cdn.steamstatic.com/apps/730/icons/econ/stickers/dreamhack/dh_gologo1.9cb84d29f38fe347f001e7057a188696bda6f67b.png",
    original: { name: "dh_gologo1", image_inventory: "econ/stickers/dreamhack/dh_gologo1" },
} satisfies ByMykelSticker;

export const stickers = (): GetStickers.Response =>
    [stickerCrownFoil, stickerS1mpleGold, stickerNotTradable].map((entry) => structuredClone(entry));
