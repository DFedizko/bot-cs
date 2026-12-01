import type { Currency } from "@/shared/model/currency/currency";
import type { MockWantedItem } from "./mock-wanted-item";
import { toMockMinorUnits } from "./to-mock-minor-units";

export const convertMockWantedItem = (item: MockWantedItem, currency: Currency): MockWantedItem =>
    item.maxFor.type === "value"
        ? { ...item, maxFor: { type: "value", value: toMockMinorUnits(item.maxFor.value, currency) } }
        : item;
