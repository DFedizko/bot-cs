import { MOCK_CATALOG_CATEGORIES } from "./mock-catalog-categories";
import { MOCK_CATALOG_EXAMPLES } from "./mock-catalog-examples";
import { MOCK_CATALOG_SKINS } from "./mock-catalog-skins";
import { WEARS } from "@/shared/model/wear/wears";
import type { MockCatalogItem } from "./mock-catalog-item";
import { MOCK_PARTIAL_WEAR_SKINS } from "./mock-partial-wear-skins";
import { toMockMarketName } from "./to-mock-market-name";

type MockCatalog = Omit<(typeof MOCK_CATALOG_EXAMPLES)[number], "wear"> & { wear: MockCatalogItem["wear"] };

const STATTRAK_VARIANTS = [false, true];
const VANILLA_KARAMBIT_IMAGE =
    "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XuWbwcuyMESA4Fdl-4nnpU7iQA3-kKnr8ytd6s2labZsLfKaGinEx-0u5LhqGHrjlElz52jRmN2sd3yfb1NzWZVwRbNeu0S5k9WxMuvh-UWA3ObnwJvj";
const VANILLA_KARAMBIT = {
    weapon: "Karambit",
    skin: null,
    wear: null,
    souvenir: false,
    category: "Knives",
    rarity: "Covert",
    imageUrl: VANILLA_KARAMBIT_IMAGE,
} as const;

const toCatalogItem = (catalog: MockCatalog): MockCatalogItem => {
    const parts = { ...catalog, category: MOCK_CATALOG_CATEGORIES[catalog.weapon] };
    return { ...parts, marketHashName: toMockMarketName(parts) };
};

const NO_SKINS: ReadonlyArray<string> = [];

const withOtherSkins = (example: (typeof MOCK_CATALOG_EXAMPLES)[number]) => [
    example,
    ...(MOCK_CATALOG_SKINS[example.weapon] ?? NO_SKINS).map((skin) => ({ ...example, skin })),
];

const EXAMPLES_WITH_SKINS = MOCK_CATALOG_EXAMPLES.flatMap(withOtherSkins);

const variantsOf = (wear: MockCatalogItem["wear"]) =>
    STATTRAK_VARIANTS.flatMap((stattrak) => EXAMPLES_WITH_SKINS.map((example) => ({ ...example, wear, stattrak })));

const vanillaKarambit = (stattrak: boolean): MockCatalogItem => ({
    ...VANILLA_KARAMBIT,
    stattrak,
    marketHashName: toMockMarketName({ ...VANILLA_KARAMBIT, stattrak }),
});

const toPartialWearItems = ({ wears, ...skin }: (typeof MOCK_PARTIAL_WEAR_SKINS)[number]): Array<MockCatalogItem> =>
    wears.map((wear) => {
        const parts = { ...skin, wear, category: MOCK_CATALOG_CATEGORIES[skin.weapon] ?? "" };
        return { ...parts, marketHashName: toMockMarketName(parts) };
    });

export function createMockCatalog(): Array<MockCatalogItem> {
    return [
        ...WEARS.flatMap(variantsOf).map(toCatalogItem),
        ...STATTRAK_VARIANTS.map(vanillaKarambit),
        ...MOCK_PARTIAL_WEAR_SKINS.flatMap(toPartialWearItems),
    ];
}
