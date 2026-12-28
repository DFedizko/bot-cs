import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/shared/ui/components/table";
import { TRADES_SORT_LABELS } from "../../model/trades-sort-labels";
import type { TradesViewModel } from "../../view-model/useTradesViewModel";
import { TradeTableRow } from "./trade-table-row";
import { TradesSortHead } from "./trades-sort-head";

type TradesTableProps = Pick<TradesViewModel, "rows" | "sortDirectionOf" | "sortBy">;

const NUMBER_HEAD = "text-right text-muted";

export function TradesTable({ rows, sortDirectionOf, sortBy }: TradesTableProps) {
    return (
        <Table aria-label="Trades" containerClassName="scroll-hint">
            <TableHeader>
                <TableRow className="hover:bg-transparent">
                    <TableHead className="text-muted">Status</TableHead>
                    <TableHead className="text-muted max-xl:sticky max-xl:left-0 max-xl:z-10 max-xl:bg-surface">
                        Skin
                    </TableHead>
                    <TableHead className={NUMBER_HEAD}>Float</TableHead>
                    <TableHead className="text-muted">Origin</TableHead>
                    <TradesSortHead
                        direction={sortDirectionOf("aboveRecommended")}
                        onSort={() => sortBy("aboveRecommended")}
                    >
                        {TRADES_SORT_LABELS.aboveRecommended}
                    </TradesSortHead>
                    <TableHead className={NUMBER_HEAD}>Cost</TableHead>
                    <TableHead className={NUMBER_HEAD}>Sale</TableHead>
                    <TableHead className={NUMBER_HEAD}>Profit</TableHead>
                    <TradesSortHead direction={sortDirectionOf("return")} onSort={() => sortBy("return")}>
                        {TRADES_SORT_LABELS.return}
                    </TradesSortHead>
                    <TableHead className={NUMBER_HEAD}>Cycle time</TableHead>
                    <TradesSortHead direction={sortDirectionOf("dailyReturn")} onSort={() => sortBy("dailyReturn")}>
                        {TRADES_SORT_LABELS.dailyReturn}
                    </TradesSortHead>
                    <TradesSortHead direction={sortDirectionOf("boughtAt")} onSort={() => sortBy("boughtAt")}>
                        {TRADES_SORT_LABELS.boughtAt}
                    </TradesSortHead>
                    <TradesSortHead direction={sortDirectionOf("soldAt")} onSort={() => sortBy("soldAt")}>
                        {TRADES_SORT_LABELS.soldAt}
                    </TradesSortHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((row) => (
                    <TradeTableRow key={row.id} row={row} />
                ))}
            </TableBody>
        </Table>
    );
}
