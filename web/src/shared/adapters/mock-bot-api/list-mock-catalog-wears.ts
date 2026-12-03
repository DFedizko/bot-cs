import type { paths } from "@/shared/api/bot-api";
import { WEARS } from "@/shared/model/wear/wears";
import type { MockCatalogItem } from "./mock-catalog-item";

type MockCatalogWears = paths["/catalog/items/wears"]["get"]["responses"][200]["content"]["application/json"];

const isWearOf = (item: MockCatalogItem) => (other: MockCatalogItem) =>
    other.wear !== null &&
    other.weapon === item.weapon &&
    other.skin === item.skin &&
    other.stattrak === item.stattrak &&
    other.souvenir === item.souvenir;

const rankOf = ({ wear }: MockCatalogItem) => WEARS.findIndex((known) => known === wear);

export function listMockCatalogWears(
    catalog: ReadonlyArray<MockCatalogItem>,
    marketHashName: string,
): MockCatalogWears {
    const item = catalog.find((known) => known.marketHashName === marketHashName);
    const wears = item?.wear ? catalog.filter(isWearOf(item)) : [];
    return { items: [...wears].sort((left, right) => rankOf(left) - rankOf(right)) };
}
