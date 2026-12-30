import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    RECORD_RECEIPT_HANDLER,
    TRADE_RECORD_REPOSITORY,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordReceiptCommand } from "@/contexts/trade-records/application/record-receipt/record-receipt.command";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    PURCHASE_ID,
    RECEIVED_AT,
    TRADE_LOCK_ENDS_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const OFFER_ID = "9000000021";

const recordReceipt = () =>
    new RecordReceiptCommand({
        purchaseId: PURCHASE_ID,
        tradeLockEndsAt: TRADE_LOCK_ENDS_AT,
        steamOfferId: OFFER_ID,
        at: RECEIVED_AT,
    });

let container: Container;

describe("RecordReceiptCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should lock the received item for trading until the end Steam reported", async () => {
        await saved(container, boughtRecord());

        await container.get(RECORD_RECEIPT_HANDLER).handle(recordReceipt());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            status: TradeRecordStatus.TRADE_LOCKED,
            receivedAt: RECEIVED_AT,
            tradeLockEndsAt: TRADE_LOCK_ENDS_AT,
        });
    });

    it("Should keep the Steam offer that brought the item", async () => {
        const record = await saved(container, boughtRecord());

        await container.get(RECORD_RECEIPT_HANDLER).handle(recordReceipt());

        const stored = await container.get(TRADE_RECORD_REPOSITORY).findById(record.getId());
        expect(stored?.toPrimitives().steamOfferId).toBe(OFFER_ID);
    });

    it("Should refuse a receipt of a purchase it never recorded, to be retried later", async () => {
        await expect(container.get(RECORD_RECEIPT_HANDLER).handle(recordReceipt())).rejects.toThrow(
            TradeRecordNotFoundError,
        );
    });
});
