import { SearchX } from "lucide-react";
import { Button } from "@/shared/ui/components/button";
import { describeNoMatch } from "../../model/describe-no-match";
import { toCatalogQuery } from "../../model/to-catalog-query";
import type { WantedItemsSearch } from "../../model/wanted-items-search";

const TITLE_ID = "wanted-items-no-match";

type WantedItemsNoMatchProps = {
    search: WantedItemsSearch;
    onSearchCatalog: (text: string) => void;
    onClear: () => void;
};

export function WantedItemsNoMatch({ search, onSearchCatalog, onClear }: WantedItemsNoMatchProps) {
    const { q, filter } = search;
    if (q === "") return <p className="py-8 text-center text-body text-muted">No wanted items match this filter.</p>;
    return (
        <section aria-labelledby={TITLE_ID} className="flex flex-col items-center gap-4 py-8 text-center">
            <span className="grid size-12 place-items-center rounded-md border border-line bg-surface-2 text-muted">
                <SearchX aria-hidden className="size-5" />
            </span>
            <div role="status" className="max-w-full">
                <h2 id={TITLE_ID} className="text-body font-semibold wrap-break-word text-ink">
                    {describeNoMatch(q, filter)}
                </h2>
            </div>
            <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
                {toCatalogQuery(q) !== null && (
                    <Button
                        className="max-w-full max-xl:h-auto max-xl:min-h-8 max-xl:py-1 max-xl:whitespace-normal"
                        onClick={() => onSearchCatalog(q)}
                    >
                        <span className="min-w-0 wrap-break-word xl:truncate">Search the catalog for “{q}”</span>
                    </Button>
                )}
                <Button variant="ghost" onClick={onClear}>
                    Clear the filter
                </Button>
            </div>
        </section>
    );
}
