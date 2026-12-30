import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import type { PurchaseProps } from "@/contexts/trade-records/domain/trade-record/trade-record-opening";
import {
    ACCOUNT_ID,
    ASSET_ID,
    BOUGHT_AT,
    DEPOSIT_ID,
    fact,
    LISTED_AT,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    RECEIVED_AT,
    REFERENCE_CENTS,
    REVERSAL_WINDOW_ENDS_AT,
    REVERSIBLE_AT,
    SALE_CENTS,
    SENT_AT,
    SALE_REFERENCE_CENTS,
    SOLD_AT,
    TRADE_LOCK_ENDS_AT,
    WEAR_FLOAT,
} from "./trade-record-history.builder";

export const purchase = (overrides: Partial<PurchaseProps> = {}): PurchaseProps => ({
    accountId: ACCOUNT_ID,
    marketHashName: MARKET_HASH_NAME,
    wearFloat: WEAR_FLOAT,
    purchaseId: PURCHASE_ID,
    purchaseCents: PURCHASE_CENTS,
    purchaseReferenceCents: REFERENCE_CENTS,
    ...overrides,
});

export const boughtRecord = (overrides: Partial<PurchaseProps> = {}, boughtAt = BOUGHT_AT): TradeRecord =>
    TradeRecord.open(purchase(overrides), fact(`purchase:${overrides.purchaseId ?? PURCHASE_ID}:opened`, boughtAt));

export const receivingRecord = (): TradeRecord => {
    const record = boughtRecord();
    record.startReceiving(fact(`purchase:${PURCHASE_ID}:receiving`, SENT_AT));
    return record;
};

const receivedUntil = (tradeLockEndsAt: number | null, record: TradeRecord): TradeRecord => {
    const { purchaseId } = record.toPrimitives();
    record.receive(fact(`purchase:${purchaseId}:received`, RECEIVED_AT), tradeLockEndsAt);
    return record;
};

export const receivedRecord = (overrides: Partial<PurchaseProps> = {}, boughtAt = BOUGHT_AT): TradeRecord =>
    receivedUntil(TRADE_LOCK_ENDS_AT, boughtRecord(overrides, boughtAt));

export const lockedRecord = (
    purchaseId = PURCHASE_ID,
    tradeLockEndsAt: number | null = null,
    accountId = ACCOUNT_ID,
): TradeRecord => receivedUntil(tradeLockEndsAt, boughtRecord({ purchaseId, accountId }));

export const listedRecord = (): TradeRecord => {
    const record = receivedRecord();
    record.list(fact(`deposit:${DEPOSIT_ID}:listed`, LISTED_AT), {
        depositId: DEPOSIT_ID,
        assetId: ASSET_ID,
        listedCents: LISTED_CENTS,
        listedReferenceCents: LISTED_REFERENCE_CENTS,
    });
    return record;
};

export const soldRecord = (soldAt = SOLD_AT): TradeRecord => {
    const record = listedRecord();
    record.sell(fact(`deposit:${DEPOSIT_ID}:sold`, soldAt), SALE_CENTS, SALE_REFERENCE_CENTS);
    return record;
};

export const reversibleRecord = (endsAt: number | null = REVERSAL_WINDOW_ENDS_AT): TradeRecord => {
    const record = soldRecord();
    record.startReversalWindow(fact(`deposit:${DEPOSIT_ID}:reversible`, REVERSIBLE_AT), endsAt);
    return record;
};
