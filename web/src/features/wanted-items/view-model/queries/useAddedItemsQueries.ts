import { useQueries } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { WantedItem } from "../../model/wanted-item";
import type { WantedItemsPage } from "../../model/wanted-items-page";
import type { WantedItemsService } from "../ports/wanted-items.service";
import { addedItemsKey } from "./added-items-key";

const NOT_KEPT_MS = 0;

const gatherItems = (results: ReadonlyArray<UseQueryResult<WantedItemsPage>>): Array<WantedItem> =>
    results.flatMap(({ data }) => data?.items ?? []);

export function useAddedItemsQueries(
    service: WantedItemsService,
    accountId: string,
    namesByPage: ReadonlyArray<ReadonlyArray<string>>,
    currency: Currency,
) {
    return useQueries({
        queries: namesByPage.map((names) => ({
            queryKey: addedItemsKey(accountId, currency, names),
            queryFn: () => service.findByNames(accountId, names, currency),
            enabled: names.length > 0,
            gcTime: NOT_KEPT_MS,
        })),
        combine: gatherItems,
    });
}
