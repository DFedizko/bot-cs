import type { paths } from "@/shared/api/bot-api";
import type { MockCatalogItem } from "./mock-catalog-item";
import type { MockWantedItem } from "./mock-wanted-item";
import { toMockCoinCents } from "./to-mock-coin-cents";
import { toMockCatalogDetails } from "./to-mock-catalog-details";

export type MockNewWantedItem = NonNullable<
    paths["/accounts/{accountId}/wanted-items"]["post"]["requestBody"]
>["content"]["application/json"];

const toMaxFor = ({ maxFor }: MockNewWantedItem): MockWantedItem["maxFor"] =>
    maxFor.type === "percentage"
        ? { type: "percentage", value: String(maxFor.value) }
        : { type: "value", value: toMockCoinCents(maxFor.value, maxFor.currency) };

const toCatalog = (item: MockCatalogItem | undefined): MockWantedItem["catalog"] =>
    item ? toMockCatalogDetails(item) : null;

export const toMockWantedItem = (
    body: MockNewWantedItem,
    catalogItem: MockCatalogItem | undefined,
    addedAt: string,
): MockWantedItem => ({
    name: body.name,
    maxFor: toMaxFor(body),
    enabled: true,
    addedAt,
    catalog: toCatalog(catalogItem),
});
