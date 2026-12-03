import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockWantedItem } from "./mock-wanted-item";
import { MOCK_SKIN_TYPE } from "./mock-skin";

type MockCatalogDetails = NonNullable<MockWantedItem["catalog"]>;

const VANILLA_SKIN = "Vanilla";

const displayedSkin = ({ type, skin }: MockCatalogItem) => (type === MOCK_SKIN_TYPE ? (skin ?? VANILLA_SKIN) : null);

export const toMockCatalogDetails = (item: MockCatalogItem): MockCatalogDetails => {
    const { type, imageUrl, rarity, weapon, wear, stattrak, souvenir } = item;
    return { type, imageUrl, rarity, weapon, skin: displayedSkin(item), wear, stattrak, souvenir };
};
