import { MOCK_CATALOG_EXAMPLES } from "./mock-catalog-examples";
import type { MockSkin } from "./mock-skin";

type MockPartialWearSkin = Omit<MockSkin, "wear"> & {
    wears: ReadonlyArray<NonNullable<MockSkin["wear"]>>;
};

const NO_IMAGE = "";
const KARAMBIT_IMAGE = MOCK_CATALOG_EXAMPLES.find(({ weapon }) => weapon === "Karambit")?.imageUrl ?? NO_IMAGE;

export const MOCK_PARTIAL_WEAR_SKINS: ReadonlyArray<MockPartialWearSkin> = [
    {
        weapon: "Karambit",
        skin: "Fade",
        wears: ["Factory New", "Minimal Wear"],
        stattrak: false,
        souvenir: false,
        rarity: "Covert",
        imageUrl: KARAMBIT_IMAGE,
    },
    {
        weapon: "Karambit",
        skin: "Fade",
        wears: ["Factory New"],
        stattrak: true,
        souvenir: false,
        rarity: "Covert",
        imageUrl: KARAMBIT_IMAGE,
    },
];
