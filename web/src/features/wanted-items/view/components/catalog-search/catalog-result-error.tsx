import { Button } from "@/shared/ui/components/button";
import type { CatalogRowSlot } from "../../../model/catalog-row";
import { catalogRowPosition } from "./catalog-row-position";

type CatalogResultErrorProps = { slot: CatalogRowSlot; onRetry: () => void };

export function CatalogResultError({ slot, onRetry }: CatalogResultErrorProps) {
    return (
        <div
            role="alert"
            style={catalogRowPosition(slot)}
            className="absolute inset-x-1 top-0 flex items-center justify-between gap-3 p-2 text-helper text-muted"
        >
            These results couldn't load.
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                Retry
            </Button>
        </div>
    );
}
