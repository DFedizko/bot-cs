import type { ByMykelKeychain } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-keychain";
import type { GetKeychains } from "@/contexts/catalog/infrastructure/http/bymykel/get-keychains";

export const charmLilAva = {
    id: "keychain-1",
    name: "Charm | Lil' Ava",
    description:
        "This charm can be attached to any weapon you own. Each attached charm can be detached by using a Charm Detachment. Detached charms will be returned to your…",
    def_index: "1",
    icon_base: "kc_missinglink",
    rarity: { id: "rarity_rare", name: "High Grade", color: "#4b69ff" },
    collections: [
        {
            id: "collection-set-kc-missinglink",
            name: "Missing Link Charm Collection",
            image: "https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/set_icons/set_kc_missinglink_png.png",
        },
    ],
    market_hash_name: "Charm | Lil' Ava",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGI6zwki4Uf_a0IWsPGiE7Fhy-I764RbsQiL8l4Xz9Cxc4_ugY5tsNvHdCDeVxbZ0trcwF37gxUUktmyEy46ueHjDPQ4lDpZ3TeQCt0S6xNazZPSiuVIioIaFSg",
    original: {
        loc_name: "#keychain_kc_missinglink_ava",
        image_inventory: "econ/keychains/missinglink/kc_missinglink_ava",
    },
} satisfies ByMykelKeychain;

export const keychains = (): GetKeychains.Response => [charmLilAva].map((entry) => structuredClone(entry));
