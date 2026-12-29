import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/shared/ui/components/button";
import { SortMenu, SortMenuContent, SortMenuOption, SortMenuTrigger } from "@/shared/ui/components/sort-menu";
import { TRADES_SORT_FIELDS } from "../../model/trades-sort-field";
import { TRADES_SORT_LABELS } from "../../model/trades-sort-labels";
import type { TradesViewModel } from "../../view-model/useTradesViewModel";

type TradesSortBarProps = Pick<TradesViewModel, "search" | "sortDirectionOf" | "sortBy">;

export function TradesSortBar({ search, sortDirectionOf, sortBy }: TradesSortBarProps) {
    const direction = sortDirectionOf(search.sort);
    const Icon = direction === "ascending" ? ArrowUp : ArrowDown;
    return (
        <div className="flex items-center gap-2">
            <SortMenu>
                <SortMenuTrigger>{TRADES_SORT_LABELS[search.sort]}</SortMenuTrigger>
                <SortMenuContent align="start" value={search.sort} onValueChange={sortBy}>
                    {TRADES_SORT_FIELDS.map((field) => (
                        <SortMenuOption key={field} value={field} closeOnClick>
                            {TRADES_SORT_LABELS[field]}
                        </SortMenuOption>
                    ))}
                </SortMenuContent>
            </SortMenu>
            <Button
                variant="outline"
                size="icon"
                aria-label={`Order: ${direction}`}
                onClick={() => sortBy(search.sort)}
            >
                <Icon aria-hidden />
            </Button>
        </div>
    );
}
