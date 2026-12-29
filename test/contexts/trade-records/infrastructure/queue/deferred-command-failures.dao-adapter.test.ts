import { alertsOf } from "@/__builders__/alerts.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADE_RECORD_FAILURES,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordSaleCommand } from "@/contexts/trade-records/application/record-sale/record-sale.command";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import type { DeferredCommandFailure } from "@/packages/application/deferred-command-failures";

const FIRST_FAILED_AT = Date.parse("2026-12-09T11:59:00.000Z");
const LAST_FAILED_AT = Date.parse("2026-12-09T12:00:00.000Z");
const ATTEMPTS = 6;
const DISK_FULL = "disk full";
const REASON = "No trade record has deposit id 900000001 yet";

const saleFailure = (): DeferredCommandFailure => ({
    deferred: {
        eventName: ItemSoldEvent.EVENT_NAME,
        command: new RecordSaleCommand({
            depositId: 900000001,
            saleCents: 1200,
            saleReferenceCents: null,
            at: FIRST_FAILED_AT,
        }),
    },
    reason: REASON,
    attempts: ATTEMPTS,
    firstFailedAt: FIRST_FAILED_AT,
    lastFailedAt: LAST_FAILED_AT,
});

let container: Container;

describe("DeferredCommandFailuresDaoAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should keep the failed fact in the failed events table", async () => {
        await container.get(TRADE_RECORD_FAILURES).handOver(saleFailure());

        expect(await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved()).toEqual([
            {
                id: 1,
                eventName: ItemSoldEvent.EVENT_NAME,
                payload: JSON.stringify(saleFailure().deferred.command),
                error: REASON,
                attempts: ATTEMPTS,
                firstFailedAt: FIRST_FAILED_AT,
                lastFailedAt: LAST_FAILED_AT,
                resolvedAt: null,
            },
        ]);
    });

    it("Should raise an error-level alert naming the fact and its attempts", async () => {
        await container.get(TRADE_RECORD_FAILURES).handOver(saleFailure());

        expect(alertsOf(container, TRADE_RECORD_ALERT)).toEqual([
            expect.objectContaining({
                level: "error",
                event: TRADE_RECORD_LOG_EVENTS.FACT_FAILED,
                fields: expect.objectContaining({ eventName: ItemSoldEvent.EVENT_NAME, attempts: ATTEMPTS }),
            }),
        ]);
    });

    it("Should raise a lost alert when the failed fact cannot be kept", async () => {
        jest.spyOn(container.get(TRADE_RECORD_FAILED_EVENTS_DAO), "record").mockRejectedValue(new Error(DISK_FULL));

        await container
            .get(TRADE_RECORD_FAILURES)
            .handOver(saleFailure())
            .catch(() => undefined);

        expect(alertsOf(container, TRADE_RECORD_ALERT)).toEqual([
            expect.objectContaining({
                event: TRADE_RECORD_LOG_EVENTS.FACT_LOST,
                fields: expect.objectContaining({ eventName: ItemSoldEvent.EVENT_NAME }),
                error: new Error(DISK_FULL),
            }),
        ]);
    });
});
