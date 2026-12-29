import type { TradeRecordEventRow } from "@/contexts/trade-records/infrastructure/daos/trade-record-event.row";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    RECORD_ID,
    REFERENCE_CENTS,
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

export const version1Events = (): TradeRecordEventRow[] => [OPENED].map(storedAsVersion1);
