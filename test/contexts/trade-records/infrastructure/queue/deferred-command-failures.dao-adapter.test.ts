import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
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
const REASON = "No trade record has deposit id 370209840 yet";
const ALERT = new RegExp(`^\\[trade-record-alert\\] .*${ItemSoldEvent.EVENT_NAME}.*${ATTEMPTS} attempts`);
const LOST = new RegExp(`^\\[trade-record-alert\\] Lost .*${ItemSoldEvent.EVENT_NAME}.*${DISK_FULL}`);

const saleFailure = (): DeferredCommandFailure => ({
    deferred: {
        eventName: ItemSoldEvent.EVENT_NAME,
        command: new RecordSaleCommand({ depositId: 370209840, saleCents: 1200, at: FIRST_FAILED_AT }),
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
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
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

    it("Should raise an error-level alert with the trade record alert prefix", async () => {
        const errorSpy = jest.spyOn(container.get(LOGGER), "error");

        await container.get(TRADE_RECORD_FAILURES).handOver(saleFailure());

        expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(ALERT));
    });

    it("Should raise a lost alert when the failed fact cannot be kept", async () => {
        jest.spyOn(container.get(TRADE_RECORD_FAILED_EVENTS_DAO), "record").mockRejectedValue(new Error(DISK_FULL));
        const errorSpy = jest.spyOn(container.get(LOGGER), "error");

        await container
            .get(TRADE_RECORD_FAILURES)
            .handOver(saleFailure())
            .catch(() => undefined);

        expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(LOST));
    });
});
