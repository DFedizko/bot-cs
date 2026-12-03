import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockWantedItem } from "./mock-wanted-item";

type MockCatalogDetails = NonNullable<MockWantedItem["catalog"]>;

const SKIN = "Skin";
const VANILLA_SKIN = "Vanilla";

const displayedSkin = ({ type, skin }: MockCatalogItem) => (type === SKIN ? (skin ?? VANILLA_SKIN) : null);

export const toMockCatalogDetails = (item: MockCatalogItem): MockCatalogDetails => {
    const { type, imageUrl, rarity, weapon, wear, stattrak, souvenir } = item;
    return { type, imageUrl, rarity, weapon, skin: displayedSkin(item), wear, stattrak, souvenir };
};
