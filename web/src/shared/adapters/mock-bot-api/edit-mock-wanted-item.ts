import type { paths } from "@/shared/api/bot-api";
import type { MockWantedItem } from "./mock-wanted-item";
import { toMockCoinCents } from "./to-mock-coin-cents";

export type MockWantedItemChanges = NonNullable<
    paths["/accounts/{accountId}/wanted-items/{name}"]["patch"]["requestBody"]
>["content"]["application/json"];

type MockMaxFor = NonNullable<MockWantedItemChanges["maxFor"]>;

const toMaxFor = (maxFor: MockMaxFor): MockWantedItem["maxFor"] =>
    maxFor.type === "percentage"
        ? { type: "percentage", value: String(maxFor.value) }
        : { type: "value", value: toMockCoinCents(maxFor.value, maxFor.currency) };

export const editMockWantedItem = (item: MockWantedItem, { maxFor, criteria }: MockWantedItemChanges) => ({
    ...item,
    maxFor: maxFor ? toMaxFor(maxFor) : item.maxFor,
    criteria: criteria ?? item.criteria,
});
