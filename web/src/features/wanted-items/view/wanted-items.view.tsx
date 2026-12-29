import { useRef } from "react";
import { Pager } from "@/shared/ui/components/pager";
import type { WantedItemsViewModel } from "../view-model/useWantedItemsViewModel";
import { WantedItemsEmpty } from "./components/wanted-items-empty";
import { WantedItemsError } from "./components/wanted-items-error";
import { WantedItemsGrid } from "./components/wanted-items-grid";
import { WantedItemsList } from "./components/wanted-items-list";
import { WantedItemsLoading } from "./components/wanted-items-loading";
import { WantedItemsNoMatch } from "./components/wanted-items-no-match";
import { WantedItemsToolbar } from "./components/wanted-items-toolbar";
import { RemoveWantedItemDialog } from "./components/remove-wanted-item-dialog";

function WantedItemsContent(viewModel: WantedItemsViewModel) {
    const { items, search, toggleItem, editItem, startRemoving, searchCatalog, clearFilterText } = viewModel;
    if (items.length === 0)
        return <WantedItemsNoMatch search={search} onSearchCatalog={searchCatalog} onClear={clearFilterText} />;
    if (search.view === "list")
        return <WantedItemsList items={items} onToggle={toggleItem} onEdit={editItem} onRemove={startRemoving} />;
    return <WantedItemsGrid items={items} onToggle={toggleItem} onEdit={editItem} onRemove={startRemoving} />;
}

export function WantedItemsView(viewModel: WantedItemsViewModel) {
    const { status, pagination, retry, selectPage, selectPageSize } = viewModel;
    const filterInput = useRef<HTMLInputElement>(null);
    const clearFilterText = () => {
        viewModel.clearFilterText();
        filterInput.current?.focus();
    };
    if (status === "empty")
        return <WantedItemsEmpty shortcutModifier={viewModel.shortcutModifier} onAdd={viewModel.openSearch} />;
    if (status === "error") return <WantedItemsError onRetry={retry} />;
    return (
        <section
            aria-label="Wanted items"
            className="@container flex flex-1 flex-col gap-4 overflow-y-auto p-3 md:p-4 lg:p-6"
        >
            <WantedItemsToolbar {...viewModel} clearFilterText={clearFilterText} filterInput={filterInput} />
            {status === "loading" ? (
                <WantedItemsLoading count={pagination.pageSize} />
            ) : (
                <WantedItemsContent {...viewModel} clearFilterText={clearFilterText} />
            )}
            {status === "ready" && (
                <Pager
                    pagination={pagination}
                    unit="items"
                    onPageChange={selectPage}
                    onPageSizeChange={selectPageSize}
                />
            )}
            <RemoveWantedItemDialog
                item={viewModel.removing}
                pending={viewModel.removePending}
                failed={viewModel.removeFailed}
                onCancel={viewModel.cancelRemoving}
                onRemove={viewModel.confirmRemoving}
                onPause={viewModel.pauseInstead}
            />
        </section>
    );
}
