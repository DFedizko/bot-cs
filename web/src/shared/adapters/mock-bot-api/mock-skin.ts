import type { MockCatalogItem } from "./mock-catalog-item";

export type MockSkin = {
    imageUrl: string;
    rarity: MockCatalogItem["rarity"];
    weapon: string;
    skin: string | null;
    wear: MockCatalogItem["wear"];
    stattrak: boolean;
    souvenir: boolean;
    phase?: MockCatalogItem["phase"];
};

export const MOCK_SKIN_TYPE = "Skin";
