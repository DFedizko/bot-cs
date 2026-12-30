import { TableCell, TableRow } from "@/shared/ui/components/table";
import type { TradeRow } from "../../model/trade-row";
import { TradeMoney } from "./trade-money";
import { TradeSkin } from "./trade-skin";
import { TradeText } from "./trade-text";
import { TradeTimeLeft } from "./trade-time-left";
import { TradeTonedText } from "./trade-toned-text";

type TradeTableRowProps = { row: TradeRow };

const NUMBER_CELL = "text-right";

export function TradeTableRow({ row }: TradeTableRowProps) {
    return (
        <TableRow className="group/trade">
            <TableCell className="text-muted">
                {row.status}
                <TradeTimeLeft lock={row.tradeLock} className="block" />
            </TableCell>
            <TableCell className="transition-colors max-xl:sticky max-xl:left-0 max-xl:z-10 max-xl:bg-surface max-xl:group-hover/trade:bg-surface-2">
                <TradeSkin
                    name={row.name}
                    imageUrl={row.imageUrl}
                    rarityName={row.rarityName}
                    tone={row.tone}
                    phase={row.phase}
                />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeText text={row.wearFloat} />
            </TableCell>
            <TableCell className="text-muted">{row.origin}</TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeText text={row.aboveReference} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeMoney money={row.cost} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeMoney money={row.sale} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeMoney money={row.profit?.value ?? null} tone={row.profit?.tone} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeTonedText value={row.return} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeText text={row.cycleTime} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeTonedText value={row.dailyReturn} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeText text={row.boughtOn} />
            </TableCell>
            <TableCell className={NUMBER_CELL}>
                <TradeText text={row.soldOn} />
            </TableCell>
        </TableRow>
    );
}
