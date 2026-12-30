import { MOCK_CATALOG_EXAMPLES } from "../mock-catalog-examples";

const findImage = (skin: string) => MOCK_CATALOG_EXAMPLES.find((example) => example.skin === skin)?.imageUrl ?? null;

const NO_PATTERN = { fadePercentage: null, bluePercentage: null };
const SELLER = { deliveryRate: 0.987, deliveryMinutes: 4 };

export const MOCK_ACTIVITY_SKINS = {
    redline: {
        itemName: "StatTrak™ AK-47 | Redline (Field-Tested)",
        recommendedPriceCents: 21_450,
        maxCents: 20_807,
        rule: { type: "percentage", value: "-3" },
        seller: SELLER,
        details: {
            ...NO_PATTERN,
            imageUrl: findImage("Redline"),
            type: "Rifle",
            rarity: "Classified",
            wearName: "Field-Tested",
            wearFloat: 0.1534827,
            stickers: [
                { name: "Sample Lion (Holo)", imageUrl: null, wear: 0 },
                { name: "Sample Comet", imageUrl: null, wear: 0.12 },
                { name: "Sample Wave (Foil)", imageUrl: null, wear: null },
            ],
        },
    },
    doppler: {
        itemName: "★ Karambit | Doppler (Factory New) - Phase 2",
        recommendedPriceCents: 126_100,
        maxCents: 122_310,
        rule: { type: "value", value: 122_310 },
        seller: { deliveryRate: null, deliveryMinutes: null },
        details: {
            ...NO_PATTERN,
            imageUrl: findImage("Doppler"),
            type: "Knife",
            rarity: "Covert",
            wearName: "Factory New",
            wearFloat: 0.012834,
            stickers: null,
        },
    },
    asiimov: {
        itemName: "AWP | Asiimov (Field-Tested)",
        recommendedPriceCents: 13_140,
        maxCents: 13_140,
        rule: { type: "percentage", value: "0" },
        seller: SELLER,
        details: {
            ...NO_PATTERN,
            imageUrl: findImage("Asiimov"),
            type: "Sniper Rifle",
            rarity: "Covert",
            wearName: "Field-Tested",
            wearFloat: 0.228145,
            stickers: null,
        },
    },
} as const;

export type MockActivitySkin = (typeof MOCK_ACTIVITY_SKINS)[keyof typeof MOCK_ACTIVITY_SKINS];
