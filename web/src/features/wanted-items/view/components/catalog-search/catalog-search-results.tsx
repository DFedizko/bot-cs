import type { CatalogRow } from "../../../model/catalog-row";
import { CatalogResult } from "./catalog-result";
import { CatalogResultSkeleton } from "./catalog-result-skeleton";

type CatalogSearchResultsProps = {
    rows: Array<CatalogRow>;
    total: number;
    totalSize: number;
    query: string;
    onChoose: (name: string) => void;
    onActivate: (index: number) => void;
};

export function CatalogSearchResults({
    rows,
    total,
    totalSize,
    query,
    onChoose,
    onActivate,
}: CatalogSearchResultsProps) {
    return (
        <div className="relative w-full" style={{ height: totalSize }}>
            {rows.map(({ item, ...slot }) =>
                item ? (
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
