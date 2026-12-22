import type { Container } from "inversify";
import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import {
    BOUGHT_AT,
    CREDITED_AT,
    fact,
    LISTED_AT,
    REVERSAL_WINDOW_ENDS_AT,
    REVERSIBLE_AT,
    SOLD_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { purchase, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { saved } from "./saved-trade-record.builder";

export type LedgerTrade = {
    purchaseId: number;
    marketHashName?: string;
    purchaseCents?: number;
    creditedCents: number;
    boughtAt?: number;
};

export const creditedTrade = ({ purchaseId, creditedCents, ...overrides }: LedgerTrade): TradeRecord => {
    const record = receivedRecord({ purchaseId, ...overrides }, overrides.boughtAt ?? BOUGHT_AT);
    const step = (name: string, at: number) => fact(`deposit:${purchaseId}:${name}`, at);
    record.list(step("listed", LISTED_AT), {
        depositId: purchaseId,
        assetId: String(purchaseId),
        listedCents: creditedCents,
    });
    record.sell(step("sold", SOLD_AT), creditedCents);
    record.startReversalWindow(step("reversible", REVERSIBLE_AT), REVERSAL_WINDOW_ENDS_AT);
    record.credit(step("credited", CREDITED_AT), creditedCents);
    return record;
};

export const manualPurchase = (purchaseId: number, boughtAt = BOUGHT_AT): TradeRecord =>
    TradeRecord.openByHand(purchase({ purchaseId }), fact(`purchase:${purchaseId}:opened`, boughtAt));

export const boughtAtPercentage = (purchaseId: number, aboveRecommendedBps: number): TradeRecord => {
    const record = receivedRecord({ purchaseId });
    record.reportAboveRecommended(fact(`purchase:${purchaseId}:above_recommended`, BOUGHT_AT), aboveRecommendedBps);
    return record;
};

export const savedLedger = async (container: Container, records: TradeRecord[]): Promise<TradeRecord[]> =>
    records.reduce<Promise<TradeRecord[]>>(
        async (previous, record) => [...(await previous), await saved(container, record)],
        Promise.resolve([]),
    );
