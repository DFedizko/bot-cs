import type { Currency } from "@/shared/model/currency/currency";
import { wantedItemsKey } from "./wanted-items-key";

const ADDED_ITEMS = "added";

export const addedItemsKey = (accountId: string, currency: Currency, names: ReadonlyArray<string>) =>
    [...wantedItemsKey(accountId), currency, ADDED_ITEMS, names] as const;
