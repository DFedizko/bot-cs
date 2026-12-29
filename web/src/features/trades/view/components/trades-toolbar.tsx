import { Search } from "lucide-react";
import { FilterChip, FilterChips } from "@/shared/ui/components/filter-chips";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/ui/components/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/components/select";
import { ALL_TRADES } from "../../model/all-trades";
import type { AllTrades } from "../../model/all-trades";
import { TRADE_ORIGIN_LABELS } from "../../model/trade-origin-labels";
import type { TradeOrigin } from "../../model/trade-origin";
import { TRADE_ORIGINS } from "../../model/trade-origins";
import type { TradeStatus } from "../../model/trade-status";
import { TRADE_STATUS_LABELS } from "../../model/trade-status-labels";
import { TRADE_STATUSES } from "../../model/trade-statuses";
import type { TradesViewModel } from "../../view-model/useTradesViewModel";

type TradesToolbarProps = Pick<TradesViewModel, "search" | "selectStatus" | "selectOrigin" | "searchSkins">;

const ALL_STATUSES_LABEL = "All statuses";
const ALL_ORIGINS_LABEL = "All";
const STATUS_ITEMS = [
    { value: ALL_TRADES, label: ALL_STATUSES_LABEL },
    ...TRADE_STATUSES.map((status) => ({ value: status, label: TRADE_STATUS_LABELS[status] })),
];

export function TradesToolbar({ search, selectStatus, selectOrigin, searchSkins }: TradesToolbarProps) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="h-8 min-w-0 max-md:flex-1 md:w-64">
                <InputGroupAddon>
                    <Search aria-hidden />
                </InputGroupAddon>
                <InputGroupInput
                    type="search"
                    aria-label="Search skins"
                    placeholder="Search skins"
                    value={search.q}
                    onChange={(event) => searchSkins(event.target.value)}
                />
            </InputGroup>
            <Select<TradeStatus | AllTrades>
                items={STATUS_ITEMS}
                value={search.status}
                onValueChange={(chosen) => chosen !== null && selectStatus(chosen)}
            >
                <SelectTrigger
                    aria-label="Status"
                    className="h-8 gap-2 rounded-md border-line bg-transparent px-3 text-sm"
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                    {STATUS_ITEMS.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <FilterChips<TradeOrigin | AllTrades>
                aria-label="Filter by origin"
                value={search.origin}
                onValueChange={selectOrigin}
                className="lg:ml-auto"
            >
                <FilterChip value={ALL_TRADES}>{ALL_ORIGINS_LABEL}</FilterChip>
                {TRADE_ORIGINS.map((origin) => (
                    <FilterChip key={origin} value={origin}>
                        {TRADE_ORIGIN_LABELS[origin]}
                    </FilterChip>
                ))}
            </FilterChips>
        </div>
    );
}
