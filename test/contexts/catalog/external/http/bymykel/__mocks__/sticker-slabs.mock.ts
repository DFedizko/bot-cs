import type { ByMykelSticker } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-sticker";
import type { GetStickerSlabs } from "@/contexts/catalog/infrastructure/http/bymykel/get-sticker-slabs";

export const slabLucky13 = {
    id: "sticker_slab-13",
    name: "Sticker Slab | Lucky 13",
    description:
        "The sticker is safely sealed in this slab. You can return the sticker to your inventory at any time by cracking open and discarding this slab.<br><br>This…",
    def_index: "13",
    rarity: { id: "rarity_rare", name: "High Grade", color: "#4b69ff" },
    crates: [
        {
            id: "crate-4007",
            name: "Sticker Capsule",
            image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bjn_lDkShjjoYbh_ikLvrz-PfRpcKeQCzPEk-p147M_SXrglx8l4m2EnoqvJS2eagchCZQiQeADrFDmxXUYlhnp",
        },
    ],
    collections: [],
    type: "Other",
    market_hash_name: "Sticker Slab | Lucky 13",
    effect: "Other",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1NHWT5ERxu5P840vzRBj_ocezqHdkvKXgOPw1dabBWTfBkL8ntrY8HXnjxR5-4DjXntioeX-WbAckCcBzE-MLsQ74zIMGCxgywg",
    original: { name: "std_thirteen", image_inventory: "econ/stickers/standard/thirteen_1355_37" },
} satisfies ByMykelSticker;

export const slabNotTradable = {
    id: "sticker_slab-1",
    name: "Sticker Slab | Shooter",
    description:
        "The sticker is safely sealed in this slab. You can return the sticker to your inventory at any time by cracking open and discarding this slab.<br><br>This…",
    def_index: "1",
    rarity: { id: "rarity_default", name: "Default", color: "#ded6cc" },
    crates: [],
    collections: [],
    type: "Event",
    market_hash_name: null,
    effect: "Other",
    tournament: { id: 1, name: "2013 DreamHack Winter" },
    image: "https://cdn.steamstatic.com/apps/730/icons/econ/stickers/dreamhack/dh_gologo1_1355_37.6a4a605722b10ac3aa0f182dceca7db332fa5b50.png",
    original: { name: "dh_gologo1", image_inventory: "econ/stickers/dreamhack/dh_gologo1_1355_37" },
} satisfies ByMykelSticker;

export const stickerSlabs = (): GetStickerSlabs.Response =>
    [slabLucky13, slabNotTradable].map((entry) => structuredClone(entry));
