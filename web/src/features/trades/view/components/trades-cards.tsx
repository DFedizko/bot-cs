import type { TradesViewModel } from "../../view-model/useTradesViewModel";
import { TradeCard } from "./trade-card";
import { TradesSortBar } from "./trades-sort-bar";

type TradesCardsProps = Pick<TradesViewModel, "rows" | "search" | "sortDirectionOf" | "sortBy">;

export function TradesCards({ rows, ...sorting }: TradesCardsProps) {
    return (
        <>
            <TradesSortBar {...sorting} />
            <ul aria-label="Trades" className="flex flex-col gap-3">
                {rows.map((row) => (
                    <li key={row.id}>
                        <TradeCard row={row} />
                    </li>
                ))}
            </ul>
        </>
    );
}
