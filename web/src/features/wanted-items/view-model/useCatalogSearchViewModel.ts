import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useCommandPaletteStore } from "@/shared/lib/store/command-palette.store";
import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import { createEditDraft } from "../model/create-edit-draft";
import { createWantedItemDraft } from "../model/create-wanted-item-draft";
import { describeResultCount } from "../model/describe-result-count";
import { toCatalogQuery } from "../model/to-catalog-query";
import { toCatalogRows } from "../model/to-catalog-rows";
import { toCatalogSearchStatus } from "../model/to-catalog-search-status";
import { findAddedItem } from "../model/find-added-item";
import { toNamesByPage } from "../model/to-names-by-page";
import { toOwnPhases } from "../model/to-own-phases";
import { toOwnWears } from "../model/to-own-wears";
import { useAddWantedItemStore } from "./ports/store/add-wanted-item.store";
import { useEditWantedItemStore } from "./ports/store/edit-wanted-item.store";
import { useWantedItemsService } from "./ports/wanted-items.service";
import { useAddedItemsQueries } from "./queries/useAddedItemsQueries";
import { useCatalogService } from "./ports/catalog.service";
import { useCatalogResults } from "./hooks/useCatalogResults";

const SEARCH_DELAY_MS = 250;
const NO_RESULTS = 0;
const UNLOADED_ROW_VALUE = "catalog-row-loading";

export function useCatalogSearchViewModel(accountId: string) {
    const text = useCommandPaletteStore((state) => state.text);
    const changeText = useCommandPaletteStore((state) => state.changeText);
    const query = toCatalogQuery(text);
    const searched = useDebouncedValue(query, SEARCH_DELAY_MS);
    const results = useCatalogResults(useCatalogService(), searched);
    const count = results.total ?? NO_RESULTS;
    const setPaletteOpen = useCommandPaletteStore((state) => state.setOpen);
    const startAdding = useAddWantedItemStore((state) => state.startAdding);
    const currency = useCurrencyPreferenceStore((state) => state.currency);

    const startEditing = useEditWantedItemStore((state) => state.startEditing);
    const added = useAddedItemsQueries(useWantedItemsService(), accountId, toNamesByPage(results.pages), currency);

    const chooseItem = (name: string) => {
        const item = results.items.find(({ marketHashName }) => marketHashName === name);
        if (!item) return;
        setPaletteOpen(false);
        const wanted = findAddedItem(added, name);
        if (wanted) startEditing(wanted, createEditDraft(wanted, currency));
        else startAdding(item, createWantedItemDraft(item, currency), toOwnPhases(item), toOwnWears(item));
    };

    return {
        text,
        query: query ?? "",
        status: toCatalogSearchStatus({ query, searched, total: results.total, failed: results.failed }),
        rows: toCatalogRows(results.rows, added),
        total: count,
        totalSize: results.totalSize,
        listRef: results.listRef,
        activeValue: results.activeItem?.marketHashName ?? UNLOADED_ROW_VALUE,
        resultCount: describeResultCount(count),
        changeText,
        chooseItem,
        moveActiveRow: results.moveActiveRow,
        activateRow: results.activateRow,
        retryFailedPage: results.retryFailedPage,
    };
}

export type CatalogSearchViewModel = ReturnType<typeof useCatalogSearchViewModel>;
