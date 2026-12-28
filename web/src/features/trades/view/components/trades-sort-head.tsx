import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { TableHead } from "@/shared/ui/components/table";
import type { SortDirection } from "../../model/to-sort-direction";

type TradesSortHeadProps = { direction: SortDirection; onSort: () => void; children: ReactNode };

const SORT_ICONS = { ascending: ArrowUp, descending: ArrowDown, none: ArrowUpDown } as const;
const UNSORTED: SortDirection = "none";

export function TradesSortHead({ direction, onSort, children }: TradesSortHeadProps) {
    const Icon = SORT_ICONS[direction];
    return (
        <TableHead aria-sort={direction} className="text-right">
            <button
                type="button"
                onClick={onSort}
                className={cn(
                    "touch-target relative inline-flex items-center gap-1 hover:text-ink",
                    direction === UNSORTED ? "text-muted" : "text-ink",
                )}
            >
                {children}
                <Icon aria-hidden className="size-3" />
            </button>
        </TableHead>
    );
}
