import { X } from "lucide-react";
import { Button } from "@/shared/ui/components/button";
import { Command, CommandInput, CommandList } from "@/shared/ui/components/command";
import { DialogClose } from "@/shared/ui/components/dialog";
import { Kbd } from "@/shared/ui/components/kbd";
import type { CatalogSearchViewModel } from "../view-model/useCatalogSearchViewModel";
import {
    CatalogSearchFooter,
    CatalogSearchLoading,
    CatalogSearchMessage,
    CatalogSearchResults,
} from "./components/catalog-search";

const SEARCH_LABEL = "Search any item";
const SEARCHING = "Searching the catalog…";
const COUNTED_STATUSES = new Set(["results", "empty"]);

function describeFooter({ status, resultCount }: CatalogSearchViewModel) {
    if (status === "loading") return SEARCHING;
    return COUNTED_STATUSES.has(status) ? resultCount : "";
}

function CatalogSearchContent(viewModel: CatalogSearchViewModel) {
    const { status, rows, total, totalSize, query, chooseItem, activateRow, retryFailedPage } = viewModel;
    if (status === "idle")
        return <CatalogSearchMessage>Type at least 2 characters to search the catalog.</CatalogSearchMessage>;
    if (status === "loading") return <CatalogSearchLoading />;
    if (status === "error")
        return (
            <CatalogSearchMessage>
                The catalog can't be searched right now. The bot may still be loading it: try again in a moment.
            </CatalogSearchMessage>
        );
    if (status === "empty")
        return (
            <CatalogSearchMessage title={`No items match “${query}”`}>
                Check the spelling, or search by weapon or skin alone.
            </CatalogSearchMessage>
        );
    return (
        <CatalogSearchResults
            rows={rows}
            total={total}
            totalSize={totalSize}
            query={query}
            onChoose={chooseItem}
            onActivate={activateRow}
            onRetry={retryFailedPage}
        />
    );
}

export function CatalogSearchView(viewModel: CatalogSearchViewModel) {
    const { text, changeText, activeValue, moveActiveRow, listRef } = viewModel;
    return (
        <Command
            label={SEARCH_LABEL}
            shouldFilter={false}
            value={activeValue}
            onKeyDown={moveActiveRow}
            disablePointerSelection
            className="p-0"
        >
            <CommandInput placeholder={`${SEARCH_LABEL}…`} value={text} onValueChange={changeText}>
                <Kbd className="pointer-coarse:hidden">esc</Kbd>
                <DialogClose
                    render={<Button variant="ghost" size="icon" aria-label="Close" className="pointer-fine:hidden" />}
                >
                    <X aria-hidden />
                </DialogClose>
            </CommandInput>
            <CommandList ref={listRef}>
                <CatalogSearchContent {...viewModel} />
            </CommandList>
            <CatalogSearchFooter>{describeFooter(viewModel)}</CatalogSearchFooter>
        </Command>
    );
}
