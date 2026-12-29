import type { TradeRecordEventRow } from "@/contexts/trade-records/infrastructure/daos/trade-record-event.row";
import {
    ACCOUNT_ID,
    ASSET_ID,
    BOUGHT_AT,
    DEPOSIT_ID,
    LISTED_AT,
    LISTED_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    RECEIVED_AT,
    RECORD_ID,
    REFERENCE_CENTS,
    SALE_CENTS,
    SOLD_AT,
    WEAR_FLOAT,
} from "../../../domain/trade-record/__builders__/trade-record-history.builder";

const VERSION_1 = 1;

type StoredFact = { eventType: string; occurredAt: number; payload: Record<string, unknown> & { factKey: string } };

const OPENED: StoredFact = {
    eventType: "trade_record.opened",
    occurredAt: BOUGHT_AT,
    payload: {
        factKey: `purchase:${PURCHASE_ID}:opened`,
        accountId: ACCOUNT_ID,
        marketHashName: MARKET_HASH_NAME,
        wearFloat: WEAR_FLOAT,
        origin: "bot",
        purchaseId: PURCHASE_ID,
        purchaseCents: PURCHASE_CENTS,
        recommendedCents: REFERENCE_CENTS,
    },
};

const RECEIVED: StoredFact = {
    eventType: "trade_record.received",
    occurredAt: RECEIVED_AT,
    payload: { factKey: `purchase:${PURCHASE_ID}:received`, tradeLockEndsAt: null },
};

const UNLOCKED: StoredFact = {
    eventType: "trade_record.unlocked",
    occurredAt: LISTED_AT,
    payload: { factKey: `deposit:${DEPOSIT_ID}:listed:${LISTED_AT}:unlocked` },
};

const LISTED: StoredFact = {
    eventType: "trade_record.listed",
    occurredAt: LISTED_AT,
    payload: {
        factKey: `deposit:${DEPOSIT_ID}:listed:${LISTED_AT}`,
        depositId: DEPOSIT_ID,
        assetId: ASSET_ID,
        listedCents: LISTED_CENTS,
    },
};

const RELISTED: StoredFact = {
    eventType: "trade_record.relisted",
    occurredAt: LISTED_AT,
    payload: { factKey: `deposit:${DEPOSIT_ID}:relisted`, listedCents: SALE_CENTS },
};

const SOLD: StoredFact = {
    eventType: "trade_record.sold",
    occurredAt: SOLD_AT,
    payload: { factKey: `deposit:${DEPOSIT_ID}:sold`, saleCents: SALE_CENTS },
};

const storedAsVersion1 = ({ eventType, occurredAt, payload }: StoredFact, position: number): TradeRecordEventRow => ({
    streamId: RECORD_ID.getValue(),
    streamVersion: position + 1,
    eventType,
    schemaVersion: VERSION_1,
    payload,
    factKey: payload.factKey,
    occurredAt,
    recordedAt: occurredAt,
});

export const version1Events = (): TradeRecordEventRow[] =>
    [OPENED, RECEIVED, UNLOCKED, LISTED, RELISTED, SOLD].map(storedAsVersion1);
