import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { TRADE_RECORD_EVENTS_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { StreamVersionConflictError } from "@/contexts/trade-records/infrastructure/daos/stream-version-conflict.error";
import { TradeRecordProjectionMapper } from "@/contexts/trade-records/infrastructure/persistence/trade-record-projection.mapper";
import type { TradeRecordCommit } from "@/contexts/trade-records/infrastructure/daos/trade-record-events.dao";
import { TradeRecordId } from "@/contexts/trade-records/domain/trade-record/trade-record-id";
import { BOUGHT_AT, PURCHASE_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord } from "../../domain/trade-record/__builders__/trade-record.builder";

const SHARED_FACT_KEY = `purchase:${PURCHASE_ID}:opened`;
const OTHER_PURCHASE_ID = PURCHASE_ID + 1;

const openingOf = (purchaseId: number, factKey: string): TradeRecordCommit => {
    const record = boughtRecord({ purchaseId });
    const streamId = TradeRecordId.create().getValue();
    const [opened] = record.pullDomainEvents();
    return {
        streamId,
        expectedVersion: 0,
        events: [
            {
                streamId,
                streamVersion: 1,
                eventType: opened.name,
                payload: { ...(opened.payload as object), factKey },
                factKey,
                schemaVersion: 1,
                occurredAt: BOUGHT_AT,
                recordedAt: BOUGHT_AT,
            },
        ],
        projection: { ...TradeRecordProjectionMapper.toRow(record.toPrimitives(), BOUGHT_AT), tradeRecordId: streamId },
    };
};

let container: Container;

describe("TradeRecordEventsDaoDrizzle", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should not mistake a fact already recorded in another stream for a version conflict", async () => {
        const dao = container.get(TRADE_RECORD_EVENTS_DAO);
        await dao.append(openingOf(PURCHASE_ID, SHARED_FACT_KEY));

        const appended = dao.append(openingOf(OTHER_PURCHASE_ID, SHARED_FACT_KEY));

        await expect(appended).rejects.not.toBeInstanceOf(StreamVersionConflictError);
    });
});
