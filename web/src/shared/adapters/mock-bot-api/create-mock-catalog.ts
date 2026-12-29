import { MOCK_CATALOG_EXAMPLES } from "./mock-catalog-examples";
import { MOCK_DOPPLER_SKINS, MOCK_DOPPLER_WEARS } from "./mock-doppler-skins";
import { MOCK_CATALOG_SKINS } from "./mock-catalog-skins";
import { WEARS } from "@/shared/model/wear/wears";
import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockSkin } from "./mock-skin";
import { MOCK_PARTIAL_WEAR_SKINS } from "./mock-partial-wear-skins";
import { MOCK_OTHER_ITEMS } from "./mock-other-items";
import { toMockSkinItem } from "./to-mock-skin-item";

const STATTRAK_VARIANTS = [false, true];
const VANILLA_KARAMBIT_IMAGE =
    "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XuWbwcuyMESA4Fdl-4nnpU7iQA3-kKnr8ytd6s2labZsLfKaGinEx-0u5LhqGHrjlElz52jRmN2sd3yfb1NzWZVwRbNeu0S5k9WxMuvh-UWA3ObnwJvj";
const VANILLA_KARAMBIT = {
    weapon: "Karambit",
    skin: null,
    wear: null,
    souvenir: false,
    rarity: "Covert",
    imageUrl: VANILLA_KARAMBIT_IMAGE,
} as const;

const NO_SKINS: ReadonlyArray<string> = [];

const withOtherSkins = (example: MockSkin) => [
    example,
    ...(MOCK_CATALOG_SKINS[example.weapon] ?? NO_SKINS).map((skin) => ({ ...example, skin })),
];

const EXAMPLES_WITH_SKINS = MOCK_CATALOG_EXAMPLES.flatMap(withOtherSkins);

const variantsOf = (wear: MockSkin["wear"]): Array<MockSkin> =>
    STATTRAK_VARIANTS.flatMap((stattrak) => EXAMPLES_WITH_SKINS.map((example) => ({ ...example, wear, stattrak })));

const dopplersIn = (wear: MockSkin["wear"]): Array<MockSkin> =>
    STATTRAK_VARIANTS.flatMap((stattrak) => MOCK_DOPPLER_SKINS.map((skin) => ({ ...skin, wear, stattrak })));

const vanillaKarambit = (stattrak: boolean): MockCatalogItem => toMockSkinItem({ ...VANILLA_KARAMBIT, stattrak });

const toPartialWearItems = ({ wears, ...skin }: (typeof MOCK_PARTIAL_WEAR_SKINS)[number]): Array<MockCatalogItem> =>
    wears.map((wear) => toMockSkinItem({ ...skin, wear }));

export function createMockCatalog(): Array<MockCatalogItem> {
    return [
        ...WEARS.flatMap(variantsOf).map(toMockSkinItem),
        ...MOCK_DOPPLER_WEARS.flatMap(dopplersIn).map(toMockSkinItem),
        ...STATTRAK_VARIANTS.map(vanillaKarambit),
        ...MOCK_PARTIAL_WEAR_SKINS.flatMap(toPartialWearItems),
        ...MOCK_OTHER_ITEMS,
    ];
}
