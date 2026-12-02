import type { CatalogRow } from "../../../model/catalog-row";
import { CatalogResult } from "./catalog-result";
import { CatalogResultError } from "./catalog-result-error";
import { CatalogResultSkeleton } from "./catalog-result-skeleton";

type CatalogSearchResultsProps = {
    rows: Array<CatalogRow>;
    total: number;
    totalSize: number;
    query: string;
    onChoose: (name: string) => void;
    onActivate: (index: number) => void;
    onRetry: () => void;
};

export function CatalogSearchResults({
    rows,
    total,
    totalSize,
    query,
    onChoose,
    onActivate,
    onRetry,
}: CatalogSearchResultsProps) {
    return (
        <div className="relative w-full" style={{ height: totalSize }}>
            {rows.map(({ item, failed, ...slot }) =>
                failed ? (
                    <CatalogResultError key={slot.index} slot={slot} onRetry={onRetry} />
                ) : item ? (
                    <CatalogResult
                        key={item.name}
                        item={item}
                        slot={slot}
                        total={total}
                        query={query}
                        onChoose={onChoose}
                        onActivate={onActivate}
                    />
                ) : (
                    <CatalogResultSkeleton key={slot.index} slot={slot} />
                ),
            )}
        </div>
    );
}
