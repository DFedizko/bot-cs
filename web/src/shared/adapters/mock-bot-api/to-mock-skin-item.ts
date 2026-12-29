import type { MockCatalogItem } from "./mock-catalog-item";
import { MOCK_SKIN_TYPE } from "./mock-skin";
import type { MockSkin } from "./mock-skin";
import { toMockMarketName } from "./to-mock-market-name";

export const toMockSkinItem = (skin: MockSkin): MockCatalogItem => {
    const marketHashName = toMockMarketName(skin);
    return { ...skin, type: MOCK_SKIN_TYPE, marketHashName, name: marketHashName, phase: skin.phase ?? null };
};
