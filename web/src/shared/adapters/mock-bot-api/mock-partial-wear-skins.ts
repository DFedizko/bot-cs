import { MOCK_DOPPLER_SKINS } from "./mock-doppler-skins";
import type { MockSkin } from "./mock-skin";

type MockPartialWearSkin = Omit<MockSkin, "wear"> & {
    wears: ReadonlyArray<NonNullable<MockSkin["wear"]>>;
};

const [{ imageUrl: KARAMBIT_IMAGE }] = MOCK_DOPPLER_SKINS;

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
