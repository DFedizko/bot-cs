import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockSkin } from "./mock-skin";
import { toMockMarketName } from "./to-mock-market-name";

const SKIN = "Skin";

export const toMockSkinItem = (skin: MockSkin): MockCatalogItem => {
    const marketHashName = toMockMarketName(skin);
    return { ...skin, type: SKIN, marketHashName, name: marketHashName };
};
