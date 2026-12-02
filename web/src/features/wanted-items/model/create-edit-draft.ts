import type { Currency } from "@/shared/model/currency/currency";
import { DEFAULT_PERCENTAGE } from "./default-percentage";
import { findWear } from "./find-wear";
import type { MaxFor } from "./max-for";
import { NO_AMOUNT } from "./no-amount";
import type { WantedItem } from "./wanted-item";
import type { WantedItemDraft } from "./wanted-item-draft";

type MaxFields = Pick<WantedItemDraft, "maxMode" | "percentage" | "value" | "currency">;

const toMaxFields = (maxFor: MaxFor, currency: Currency): MaxFields =>
    maxFor.type === "percentage"
        ? { maxMode: "percentage", percentage: String(maxFor.value), value: NO_AMOUNT, currency }
        : {
              maxMode: "value",
              percentage: DEFAULT_PERCENTAGE,
              value: maxFor.value,
              currency: maxFor.currency,
          };

export const createEditDraft = ({ maxFor, criteria, enabled }: WantedItem, currency: Currency): WantedItemDraft => ({
    ...toMaxFields(maxFor, currency),
    wear: findWear(criteria),
    enabled,
});
