import type { MockCatalogItem } from "./mock-catalog-item";

type MockPartialWearSkin = Omit<MockCatalogItem, "marketHashName" | "wear" | "category"> & {
    wears: ReadonlyArray<NonNullable<MockCatalogItem["wear"]>>;
};

const KARAMBIT_FADE_IMAGE =
    "https://community.akamai.steamstatic.com/economy/image/-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpovbSsLQJf2PLacDBA5ciJlY20k_jkI7fUhFRB4MRij7j--YXygED6qRVoMm-gJYOWdVdoN1yC_1S-xLvo0cO-7cjBnXFhvyFw4X3dnhXmyBVOcKUx0r_5mqBQ";

export const MOCK_PARTIAL_WEAR_SKINS: ReadonlyArray<MockPartialWearSkin> = [
    {
        weapon: "Karambit",
        skin: "Fade",
        wears: ["Factory New", "Minimal Wear"],
        stattrak: false,
        souvenir: false,
        rarity: "Covert",
        imageUrl: KARAMBIT_FADE_IMAGE,
    },
    {
        weapon: "Karambit",
        skin: "Fade",
        wears: ["Factory New"],
        stattrak: true,
        souvenir: false,
        rarity: "Covert",
        imageUrl: KARAMBIT_FADE_IMAGE,
    },
];
