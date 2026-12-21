import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { toValueTone } from "@/shared/model/tone/to-value-tone";
import type { FigurePart } from "./figure-part";
import { formatFigure } from "./format-figure";
import type { SummaryCard } from "./summary-card";
import { TO_FIGURE_PARTS } from "./to-figure-parts";
import type { TradesSummary } from "./trades-summary";

const NONE = 0;

type CardShape = Pick<SummaryCard, "label"> &
    Partial<Omit<SummaryCard, "label" | "text">> & {
        parts: ReadonlyArray<FigurePart>;
    };

const toCard = ({ label, parts, coin = false, tone = null, note = null }: CardShape): SummaryCard => ({
    label,
    text: formatFigure(parts),
    parts,
    coin,
    tone,
    note,
});

const noteWithoutCost = (count: number) => (count > NONE ? `${count} without a known cost` : null);

export function toSummaryCards(summary: TradesSummary): Array<SummaryCard> {
    const coin = summary.currency === COIN_CURRENCY;
    return [
        toCard({
            label: "Average return",
            parts: TO_FIGURE_PARTS.basisPoints(summary.averageReturnBps),
            tone: toValueTone(summary.averageReturnBps),
        }),
        toCard({ label: "Average cycle time", parts: TO_FIGURE_PARTS.cycleTime(summary.averageCycleTimeMs) }),
        toCard({
            label: "Realized profit",
            parts: TO_FIGURE_PARTS.signedMoney(summary.totalProfitCents, summary.currency),
            coin,
            tone: toValueTone(summary.totalProfitCents),
        }),
        toCard({
            label: "Average daily return",
            parts: TO_FIGURE_PARTS.partsPerMillion(summary.averageDailyReturnPpm),
            tone: toValueTone(summary.averageDailyReturnPpm),
        }),
        toCard({
            label: "Money in open trades",
            parts: TO_FIGURE_PARTS.money(summary.openTradesCostCents, summary.currency),
            coin,
            note: noteWithoutCost(summary.openTradesWithoutCost),
        }),
        toCard({
            label: "Credited trades",
            parts: TO_FIGURE_PARTS.count(summary.creditedTrades),
            note: noteWithoutCost(summary.tradesWithoutCost),
        }),
    ];
}
