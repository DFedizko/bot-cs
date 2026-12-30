import type { TradeRow } from "../../model/trade-row";
import { TRADES_SORT_LABELS } from "../../model/trades-sort-labels";
import { TradeField } from "./trade-field";
import { TradeMoney } from "./trade-money";
import { TradeSkin } from "./trade-skin";
import { TradeText } from "./trade-text";
import { TradeTimeLeft } from "./trade-time-left";
import { TradeTonedText } from "./trade-toned-text";

type TradeCardProps = { row: TradeRow };

export function TradeCard({ row }: TradeCardProps) {
    return (
        <article
            aria-label={row.name}
            className="flex flex-col gap-3 rounded-lg border border-line bg-surface-2 p-3 text-sm"
        >
            <header className="flex items-start justify-between gap-3">
                <TradeSkin
                    name={row.name}
                    imageUrl={row.imageUrl}
                    rarityName={row.rarityName}
                    tone={row.tone}
                    phase={row.phase}
                    className="min-w-0"
                    nameClassName="whitespace-normal"
                />
                <div className="flex shrink-0 flex-col items-end gap-1">
                    <p className="rounded-full border border-line px-2 py-1 text-xs text-muted">{row.status}</p>
                    <TradeTimeLeft lock={row.tradeLock} className="px-2" />
                </div>
            </header>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1">
                <TradeField label="Cost">
                    <TradeMoney money={row.cost} />
                </TradeField>
                <TradeField label="Sale">
                    <TradeMoney money={row.sale} />
                </TradeField>
                <TradeField label="Profit">
                    <TradeMoney money={row.profit?.value ?? null} tone={row.profit?.tone} />
                </TradeField>
                <TradeField label={TRADES_SORT_LABELS.return}>
                    <TradeTonedText value={row.return} />
                </TradeField>
                <TradeField label={TRADES_SORT_LABELS.boughtAt}>
                    <TradeText text={row.boughtOn} />
                </TradeField>
                <TradeField label={TRADES_SORT_LABELS.soldAt}>
                    <TradeText text={row.soldOn} />
                </TradeField>
                <TradeField label={TRADES_SORT_LABELS.aboveReference}>
                    <TradeText text={row.aboveReference} />
                </TradeField>
                <TradeField label="Float">
                    <TradeText text={row.wearFloat} />
                </TradeField>
                <TradeField label={TRADES_SORT_LABELS.dailyReturn}>
                    <TradeTonedText value={row.dailyReturn} />
                </TradeField>
                <TradeField label="Cycle time">
                    <TradeText text={row.cycleTime} />
                </TradeField>
                <TradeField label="Origin">{row.origin}</TradeField>
            </dl>
        </article>
    );
}
