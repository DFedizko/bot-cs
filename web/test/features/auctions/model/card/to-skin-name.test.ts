import { describe, expect, it } from "bun:test";
import { toSkinName } from "@/features/auctions/model/card/to-skin-name";

const PLAIN = { phase: null, isStatTrak: false, isSouvenir: false };

describe("toSkinName", () => {
    it.each([
        ["AWP | Asiimov (Field-Tested)", { ...PLAIN, fullName: "AWP | Asiimov", weapon: "AWP", skin: "Asiimov" }],
        [
            "★ StatTrak™ Karambit | Doppler (Factory New) - Phase 2",
            {
                fullName: "★ Karambit | Doppler",
                weapon: "★ Karambit",
                skin: "Doppler",
                phase: "Phase 2",
                isStatTrak: true,
                isSouvenir: false,
            },
        ],
        [
            "Souvenir AWP | Dragon Lore (Field-Tested)",
            { ...PLAIN, fullName: "AWP | Dragon Lore", weapon: "AWP", skin: "Dragon Lore", isSouvenir: true },
        ],
        ["★ Karambit", { ...PLAIN, fullName: "★ Karambit", weapon: null, skin: "★ Karambit" }],
        [
            "Sticker | Sample Lion (Holo) | Sampleville 2020",
            {
                ...PLAIN,
                fullName: "Sticker | Sample Lion (Holo) | Sampleville 2020",
                weapon: "Sticker",
                skin: "Sample Lion (Holo) | Sampleville 2020",
            },
        ],
        [null, { ...PLAIN, fullName: "Name not known yet", weapon: null, skin: "Name not known yet" }],
    ])("Should read the parts of %s", (itemName, expected) => {
        const name = toSkinName(itemName);

        expect(name).toEqual(expected);
    });
});
