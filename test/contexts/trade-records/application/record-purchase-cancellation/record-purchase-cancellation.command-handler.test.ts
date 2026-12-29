import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    PURCHASE_CANCEL_HANDLER,
    RECORD_PURCHASE_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { RecordPurchaseCancellationCommand } from "@/contexts/trade-records/application/record-purchase-cancellation/record-purchase-cancellation.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    BOUGHT_DEPOSIT_ID,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    REFERENCE_CENTS,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const CANCELLED_AT = BOUGHT_AT + 60_000;
const PURCHASE = {
    accountId: ACCOUNT_ID,
    purchaseId: PURCHASE_ID,
    depositId: BOUGHT_DEPOSIT_ID,
    marketHashName: MARKET_HASH_NAME,
    purchaseCents: PURCHASE_CENTS,
    purchaseReferenceCents: REFERENCE_CENTS,
    wearFloat: WEAR_FLOAT,
    at: BOUGHT_AT,
};

const recordPurchase = () =>
    container
        .get(RECORD_PURCHASE_HANDLER)
        .handle(new RecordPurchaseCommand({ ...PURCHASE, itemDetails: itemDetails() }));
const cancelPurchase = () =>
    container.get(PURCHASE_CANCEL_HANDLER).handle(new RecordPurchaseCancellationCommand(PURCHASE, CANCELLED_AT));
const recordedEvents = () => container.get(TRADE_RECORD_EVENTS_DAO).readAll();
const lastFact = async () => {
    const last = (await recordedEvents()).at(-1);
    return { factKey: last?.factKey, occurredAt: last?.occurredAt };
};

let container: Container;

describe("RecordPurchaseCancellationCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should end a record on its way to us as cancelled, when csgoempire cancelled it", async () => {
        await recordPurchase();

        await cancelPurchase();

        const [row] = await projectionOf(container);
        expect({ status: row.status, ...(await lastFact()) }).toEqual({
            status: TradeRecordStatus.CANCELLED,
            factKey: `purchase:${PURCHASE_ID}:cancelled`,
            occurredAt: CANCELLED_AT,
        });
    });

    it("Should record nothing when the same cancellation is reported again", async () => {
        await recordPurchase();
        await cancelPurchase();
        const recorded = await recordedEvents();

        await cancelPurchase();

        expect(await recordedEvents()).toEqual(recorded);
    });

    it("Should open and cancel a purchase made by hand that has no record yet", async () => {
        await cancelPurchase();

        expect(await projectionOf(container)).toEqual([
            expect.objectContaining({
                status: TradeRecordStatus.CANCELLED,
                origin: TradeRecordOrigin.MANUAL,
                purchaseId: PURCHASE_ID,
                boughtAt: BOUGHT_AT,
            }),
        ]);
    });

    it("Should reverse a purchase whose item had already arrived, as the reconciler does", async () => {
        await saved(container, receivedRecord({ purchaseId: PURCHASE_ID }));

        await cancelPurchase();

        const [row] = await projectionOf(container);
        expect({ status: row.status, ...(await lastFact()) }).toEqual({
            status: TradeRecordStatus.REVERSED,
            factKey: `purchase:${PURCHASE_ID}:reversed`,
            occurredAt: CANCELLED_AT,
        });
    });

    it("Should leave a cancelled record alone when its purchase is confirmed late", async () => {
        await cancelPurchase();
        const recorded = await recordedEvents();

        await recordPurchase();

        expect(await recordedEvents()).toEqual(recorded);
    });
});
