import { definePort } from "@/shared/lib/define-port";
import type { Currency } from "@/shared/model/currency/currency";
import type { NewWantedItem } from "../../model/new-wanted-item";
import type { WantedItemChanges } from "../../model/wanted-item-changes";
import type { WantedItemsPage } from "../../model/wanted-items-page";
import type { WantedItemsQuery } from "../../model/wanted-items-query";

const WANTED_ITEMS_SERVICE_PORT = "WantedItemsService";

export interface WantedItemsService {
    list: (accountId: string, query: WantedItemsQuery, currency: Currency) => Promise<WantedItemsPage>;
    findByNames: (accountId: string, names: ReadonlyArray<string>, currency: Currency) => Promise<WantedItemsPage>;
    setEnabled: (accountId: string, name: string, enabled: boolean) => Promise<void>;
    add: (accountId: string, item: NewWantedItem) => Promise<void>;
    edit: (accountId: string, name: string, changes: WantedItemChanges) => Promise<void>;
    remove: (accountId: string, name: string) => Promise<void>;
}

export const { Provider: WantedItemsServiceProvider, usePort: useWantedItemsService } =
    definePort<WantedItemsService>(WANTED_ITEMS_SERVICE_PORT);
