import { useState } from "react";
import type { KeyboardEvent } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useCommandPaletteStore } from "@/shared/lib/store/command-palette.store";
import { createWantedItemDraft } from "../model/create-wanted-item-draft";
import { describeResultCount } from "../model/describe-result-count";
import { findCatalogItem } from "../model/find-catalog-item";
import { toCatalogQuery } from "../model/to-catalog-query";
import { toCatalogRows } from "../model/to-catalog-rows";
import { toCatalogSearchStatus } from "../model/to-catalog-search-status";
import { toNextActiveRow } from "../model/to-next-active-row";
import { toRowKey } from "../model/to-row-key";
import { useAddWantedItemStore } from "./ports/store/add-wanted-item.store";
import { useCatalogService } from "./ports/catalog.service";
import { useCatalogActiveRow } from "./hooks/useCatalogActiveRow";
import { useCatalogPages } from "./hooks/useCatalogPages";
import { useCatalogPaging } from "./hooks/useCatalogPaging";
import { useCatalogVirtualizer } from "./hooks/useCatalogVirtualizer";

const SEARCH_DELAY_MS = 250;
const NO_RESULTS = 0;
const UNLOADED_ROW_VALUE = "catalog-row-loading";

export function useCatalogSearchViewModel() {
    const [text, setText] = useState("");
    const query = toCatalogQuery(text);
    const searched = useDebouncedValue(query, SEARCH_DELAY_MS);
    const { search, pages, total, jumpTo } = useCatalogPages(useCatalogService(), searched);
    const { activeIndex, activateRow } = useCatalogActiveRow(searched);
    const count = total ?? NO_RESULTS;
    const { listRef, scrollToRow, slots, nearby, totalSize } = useCatalogVirtualizer(count, activeIndex, searched);
    useCatalogPaging({ search, pages, nearby, jumpTo });
    const setPaletteOpen = useCommandPaletteStore((state) => state.setOpen);
    const startAdding = useAddWantedItemStore((state) => state.startAdding);

    const chooseItem = (name: string) => {
        const item = pages.flatMap(({ items }) => items).find(({ marketHashName }) => marketHashName === name);
        if (!item) return;
        setPaletteOpen(false);
        setText("");
        startAdding(item, createWantedItemDraft(item));
    };

    const moveActiveRow = (event: KeyboardEvent) => {
        if (event.nativeEvent.isComposing) return;
        const next = toNextActiveRow(toRowKey(event), activeIndex, count);
        if (next === undefined) return;
        event.preventDefault();
        activateRow(next);
        scrollToRow(next);
    };

    return {
        text,
        query: query ?? "",
        status: toCatalogSearchStatus({ query, searched, total, failed: search.isError }),
        rows: toCatalogRows(slots, pages),
        total: count,
        totalSize,
        listRef,
        activeValue: findCatalogItem(pages, activeIndex)?.marketHashName ?? UNLOADED_ROW_VALUE,
        resultCount: describeResultCount(count),
        changeText: setText,
        chooseItem,
        moveActiveRow,
        activateRow,
    };
}

export type CatalogSearchViewModel = ReturnType<typeof useCatalogSearchViewModel>;
