import type { Currency } from "@/shared/model/currency/currency";
import type { Rarity } from "@/shared/model/rarity/rarity";
import type { TradeOrigin } from "./trade-origin";
import type { TradeStatus } from "./trade-status";

export type TradeCatalog = { imageUrl: string; rarity: Rarity | null };

export type TradeRecord = {
    id: string;
    marketHashName: string;
    status: TradeStatus;
    origin: TradeOrigin;
    wearFloat: number | null;
    costCents: number | null;
    aboveRecommendedBps: number | null;
    saleCents: number | null;
    profitCents: number | null;
    returnBps: number | null;
    cycleTimeMs: number | null;
    dailyReturnPpm: number | null;
    boughtAt: string | null;
    soldAt: string | null;
    catalog: TradeCatalog | null;
    currency: Currency;
};
