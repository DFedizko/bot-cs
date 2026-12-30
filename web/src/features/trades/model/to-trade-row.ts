import type { Currency } from "@/shared/model/currency/currency";
import { formatMoney } from "@/shared/model/currency/format-money";
import { toRarityTone } from "@/shared/model/rarity/to-rarity-tone";
import { formatCycleTime } from "./format-cycle-time";
import { formatSignedMoney } from "@/shared/model/currency/format-signed-money";
import { formatSignedPercent } from "@/shared/model/percent/format-signed-percent";
import { formatTradeDate } from "./format-trade-date";
import { formatWearFloat } from "./format-wear-float";
import type { TonedText } from "./toned-value";
import { toValueTone } from "@/shared/model/tone/to-value-tone";
import { toTradeLock } from "./to-trade-lock";
import { TRADE_ORIGIN_LABELS } from "./trade-origin-labels";
import type { TradeRecord } from "./trade-record";
import type { TradeRow } from "./trade-row";
import { TRADE_STATUS_LABELS } from "./trade-status-labels";

const BASIS_POINTS_PER_PERCENT = 100;
const PARTS_PER_MILLION_PER_PERCENT = 10_000;

const known = <TValue, TResult>(value: TValue | null, describe: (known: TValue) => TResult): TResult | null =>
    value === null ? null : describe(value);

const toPercent = (value: number, perPercent: number): TonedText => ({
    text: formatSignedPercent(value / perPercent),
    tone: toValueTone(value),
});

const toAboveReference = (bps: number) => formatSignedPercent(bps / BASIS_POINTS_PER_PERCENT);

const toMoney = (currency: Currency) => (minorUnits: number) => formatMoney(minorUnits, currency);

export function toTradeRow(record: TradeRecord, now: number): TradeRow {
    const { catalog, currency } = record;
    const rarity = catalog?.rarity ?? null;
    return {
        id: record.id,
        name: record.marketHashName,
        imageUrl: catalog?.imageUrl ?? null,
        rarityName: rarity,
        tone: known(rarity, toRarityTone),
        status: TRADE_STATUS_LABELS[record.status],
        tradeLock: toTradeLock(record, now),
        origin: TRADE_ORIGIN_LABELS[record.origin],
        phase: record.phase,
        wearFloat: known(record.wearFloat, formatWearFloat),
        patternNumber: record.patternNumber,
        rarePatterns: record.rarePatterns,
        cost: known(record.costCents, toMoney(currency)),
        aboveReference: known(record.aboveReferenceBps, toAboveReference),
        sale: known(record.saleCents, toMoney(currency)),
        profit: known(record.profitCents, (cents) => ({
            value: formatSignedMoney(cents, currency),
            tone: toValueTone(cents),
        })),
        return: known(record.returnBps, (bps) => toPercent(bps, BASIS_POINTS_PER_PERCENT)),
        cycleTime: known(record.cycleTimeMs, formatCycleTime),
        dailyReturn: known(record.dailyReturnPpm, (ppm) => toPercent(ppm, PARTS_PER_MILLION_PER_PERCENT)),
        boughtOn: known(record.boughtAt, formatTradeDate),
        soldOn: known(record.soldAt, formatTradeDate),
    };
}
