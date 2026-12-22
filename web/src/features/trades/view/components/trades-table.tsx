import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/shared/ui/components/table";
import type { TradesViewModel } from "../../view-model/useTradesViewModel";
import { TradeTableRow } from "./trade-table-row";
import { TradesSortHead } from "./trades-sort-head";

type TradesTableProps = Pick<TradesViewModel, "rows" | "sortDirectionOf" | "sortBy">;

const NUMBER_HEAD = "text-right text-muted";

export function TradesTable({ rows, sortDirectionOf, sortBy }: TradesTableProps) {
    return (
        <Table aria-label="Trades">
            <TableHeader>
                <TableRow className="hover:bg-transparent">
                    <TableHead className="text-muted">Status</TableHead>
                    <TableHead className="text-muted">Skin</TableHead>
                    <TableHead className={NUMBER_HEAD}>Float</TableHead>
                    <TableHead className="text-muted">Origin</TableHead>
                    <TableHead className={NUMBER_HEAD}>Cost</TableHead>
                    <TradesSortHead
                        direction={sortDirectionOf("aboveRecommended")}
                        onSort={() => sortBy("aboveRecommended")}
                    >
                        % off
                    </TradesSortHead>
                    <TableHead className={NUMBER_HEAD}>Sale</TableHead>
                    <TableHead className={NUMBER_HEAD}>Profit</TableHead>
                    <TradesSortHead direction={sortDirectionOf("return")} onSort={() => sortBy("return")}>
                        Return
                    </TradesSortHead>
                    <TableHead className={NUMBER_HEAD}>Cycle time</TableHead>
                    <TradesSortHead direction={sortDirectionOf("dailyReturn")} onSort={() => sortBy("dailyReturn")}>
                        Daily return
                    </TradesSortHead>
                    <TradesSortHead direction={sortDirectionOf("boughtAt")} onSort={() => sortBy("boughtAt")}>
                        Bought
                    </TradesSortHead>
                    <TradesSortHead direction={sortDirectionOf("soldAt")} onSort={() => sortBy("soldAt")}>
                        Sold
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
