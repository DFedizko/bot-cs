import { createEditDraft } from "../model/create-edit-draft";
import { toFilterChoices } from "../model/to-filter-choices";
import { toWantedItemView } from "../model/to-wanted-item-view";
import { toWantedItemsQuery } from "../model/to-wanted-items-query";
import { toWantedItemsStatus } from "../model/to-wanted-items-status";
import type { SearchChangeOptions, WantedItemsSearch } from "../model/wanted-items-search";
import { WANTED_ITEMS_PAGE_SIZES } from "../model/wanted-items-page-sizes";
import { useLastPageRedirect } from "@/shared/hooks/useLastPageRedirect";
import { useShortcutModifier } from "@/shared/hooks/useShortcutModifier";
import { toPaginationState } from "@/shared/lib/pagination/to-pagination-state";
import { useCommandPaletteStore } from "@/shared/lib/store/command-palette.store";
import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import { useFilterText } from "./hooks/useFilterText";
import { useWantedItemsSearchActions } from "./hooks/useWantedItemsSearchActions";
import { useToggleWantedItemMutation } from "./mutations/useToggleWantedItemMutation";
import { useWantedItemsService } from "./ports/wanted-items.service";
import { useEditWantedItemStore } from "./ports/store/edit-wanted-item.store";
import { useWantedItemsQuery } from "./queries/useWantedItemsQuery";
import { useRemoveWantedItemViewModel } from "./useRemoveWantedItemViewModel";

type WantedItemsViewModelProps = {
    accountId: string;
    search: WantedItemsSearch;
    onSearchChange: (search: WantedItemsSearch, options?: SearchChangeOptions) => void;
};

const NO_ITEMS = 0;

export function useWantedItemsViewModel({ accountId, search, onSearchChange }: WantedItemsViewModelProps) {
    const service = useWantedItemsService();
    const currency = useCurrencyPreferenceStore((state) => state.currency);
    const query = toWantedItemsQuery(search);
    const { data, isPending, isError, isPlaceholderData, refetch } = useWantedItemsQuery(
        service,
        accountId,
        query,
        currency,
    );
    const { mutate: toggle } = useToggleWantedItemMutation(service, accountId);
    const counts = data?.counts;
    const pagination = toPaginationState(data?.total ?? NO_ITEMS, search, WANTED_ITEMS_PAGE_SIZES);
    const setPaletteOpen = useCommandPaletteStore((state) => state.setOpen);
    const searchCatalog = useCommandPaletteStore((state) => state.openWith);
    const { applyText, ...searchActions } = useWantedItemsSearchActions(search, onSearchChange);
    const startEditing = useEditWantedItemStore((state) => state.startEditing);
    const toggleItem = (name: string, enabled: boolean) => toggle({ name, enabled });
    const editItem = (name: string) => {
        const item = data?.items.find((wanted) => wanted.name === name);
        if (item) startEditing(item, createEditDraft(item, currency));
    };
    useLastPageRedirect(search, data && !isPlaceholderData ? pagination.pageCount : null, onSearchChange);
    return {
        status: toWantedItemsStatus({ isPending, isError, isPlaceholderData, total: data?.total, counts }),
        search,
        items: data?.items.map(toWantedItemView) ?? [],
        filters: toFilterChoices(counts),
        bidding: counts ? { enabled: counts.enabled, all: counts.all } : null,
        pagination,
        ...searchActions,
        ...useFilterText({ accountId, applied: search.q, onApply: applyText }),
        toggleItem,
        editItem,
        ...useRemoveWantedItemViewModel(service, accountId, toggleItem),
        retry: () => void refetch(),
        shortcutModifier: useShortcutModifier(),
        openSearch: () => setPaletteOpen(true),
        searchCatalog,
    };
}

export type WantedItemsViewModel = ReturnType<typeof useWantedItemsViewModel>;
