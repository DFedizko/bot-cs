import { Skeleton } from "@/shared/ui/components/skeleton";
import type { CatalogRowSlot } from "../../../model/catalog-row";
import { catalogRowPosition } from "./catalog-row-position";

type CatalogResultSkeletonProps = { slot: CatalogRowSlot };

export function CatalogResultSkeleton({ slot }: CatalogResultSkeletonProps) {
    return (
        <div
            aria-hidden
            data-testid="loading-row"
            style={catalogRowPosition(slot)}
            className="absolute inset-x-1 top-0 flex items-center gap-3 p-2"
        >
            <Skeleton className="size-12 rounded-md" />
            <span className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
            </span>
            <Skeleton className="h-6 w-20 rounded-full" />
        </div>
    );
}
