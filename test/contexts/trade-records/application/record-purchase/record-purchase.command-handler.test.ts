import { fullItemDetails, itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { logged } from "@/__builders__/logged.builder";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    RECORD_PURCHASE_ATTEMPT_HANDLER,
    RECORD_PURCHASE_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { RecordPurchaseAttemptCommand } from "@/contexts/trade-records/application/record-purchase-attempt/record-purchase-attempt.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    BOUGHT_DEPOSIT_ID,
    fact,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    REFERENCE_CENTS,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { receivingRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const OTHER_ACCOUNT_ID = 900004;
const OTHER_DEPOSIT_ID = 900000006;
const ATTEMPTED_AT = BOUGHT_AT - 1;
const OUTBID_GAP_CENTS = 50;
const OUTBID_BOT_CENTS = PURCHASE_CENTS - OUTBID_GAP_CENTS;
const FIXED_PRICE_CENTS = PURCHASE_CENTS;
const DESCRIBED = "trade_record.item_described";

const tradeLockedRecord = () => {
    const record = receivingRecord();
    record.receive(fact(`purchase:${PURCHASE_ID}:received`), null);
    return record;
};

const cancelledRecord = () => {
    const record = receivingRecord();
    record.cancel(fact(`purchase:${PURCHASE_ID}:cancelled`));
    return record;
};

const recordPurchase = (described = itemDetails()) =>
    new RecordPurchaseCommand({
        accountId: ACCOUNT_ID,
        purchaseId: PURCHASE_ID,
        depositId: BOUGHT_DEPOSIT_ID,
        marketHashName: MARKET_HASH_NAME,
        purchaseCents: PURCHASE_CENTS,
        purchaseReferenceCents: REFERENCE_CENTS,
        wearFloat: WEAR_FLOAT,
        itemDetails: described,
        at: BOUGHT_AT,
    });

const attempted = (
    valueCents = PURCHASE_CENTS,
    accountId = ACCOUNT_ID,
    depositId = BOUGHT_DEPOSIT_ID,
    kind = PurchaseAttemptKind.BID,
) =>
    container
        .get(RECORD_PURCHASE_ATTEMPT_HANDLER)
        .handle(new RecordPurchaseAttemptCommand({ accountId, depositId, kind, valueCents, at: ATTEMPTED_AT }));

const originOfTheRecord = async () => (await projectionOf(container))[0]?.origin;

let container: Container;

describe("RecordPurchaseCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should open a trade record of the bot's purchase, on its way to us", async () => {
        await attempted();

        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            status: TradeRecordStatus.RECEIVING,
            origin: TradeRecordOrigin.BOT,
            purchaseId: PURCHASE_ID,
            purchaseCents: PURCHASE_CENTS,
            purchaseReferenceCents: REFERENCE_CENTS,
            wearFloat: WEAR_FLOAT,
            boughtAt: BOUGHT_AT,
        });
    });

    it("Should take a purchase won at one of the bot's bids as the bot's", async () => {
        await attempted(OUTBID_BOT_CENTS);
        await attempted(PURCHASE_CENTS);

        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        expect(await originOfTheRecord()).toBe(TradeRecordOrigin.BOT);
    });

    it("Should take a purchase the person won after outbidding the bot as bought by hand", async () => {
        await attempted(OUTBID_BOT_CENTS);

        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        expect(await originOfTheRecord()).toBe(TradeRecordOrigin.MANUAL);
    });

    it("Should take a fixed-price item the bot withdrew as the bot's", async () => {
        await attempted(FIXED_PRICE_CENTS, ACCOUNT_ID, BOUGHT_DEPOSIT_ID, PurchaseAttemptKind.WITHDRAWAL);

        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        expect(await originOfTheRecord()).toBe(TradeRecordOrigin.BOT);
    });

    it("Should take a purchase no bot attempt explains as bought by hand", async () => {
        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        expect(await originOfTheRecord()).toBe(TradeRecordOrigin.MANUAL);
    });

    it("Should take a purchase of another deposit than the bot tried to buy as bought by hand", async () => {
        await attempted(PURCHASE_CENTS, ACCOUNT_ID, OTHER_DEPOSIT_ID);

        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        expect(await originOfTheRecord()).toBe(TradeRecordOrigin.MANUAL);
    });

    it("Should take a purchase another account tried to buy as bought by hand", async () => {
        await attempted(PURCHASE_CENTS, OTHER_ACCOUNT_ID);

        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        expect(await originOfTheRecord()).toBe(TradeRecordOrigin.MANUAL);
    });

    it("Should record nothing when the same purchase is confirmed again", async () => {
        const handler = container.get(RECORD_PURCHASE_HANDLER);
        await handler.handle(recordPurchase());

        await handler.handle(recordPurchase());

        expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toHaveLength(2);
    });

    describe("describing the item", () => {
        const factsRecorded = async () =>
            (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).map(({ eventType }) => eventType);

        it("Should record and project what makes the item special, dated at the purchase", async () => {
            await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase(fullItemDetails()));

            const [row] = await projectionOf(container);
            const events = await container.get(TRADE_RECORD_EVENTS_DAO).readAll();
            expect(row).toMatchObject({ status: TradeRecordStatus.RECEIVING, ...fullItemDetails() });
            expect(events.find(({ eventType }) => eventType === DESCRIBED)).toMatchObject({
                factKey: `purchase:${PURCHASE_ID}:described`,
                occurredAt: BOUGHT_AT,
            });
        });

        it("Should record no description of a plain item, and project it as unknown", async () => {
            await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

            const [row] = await projectionOf(container);
            expect(row).toMatchObject(itemDetails());
            expect(await factsRecorded()).not.toContain(DESCRIBED);
        });

        it("Should describe the item once when the same purchase is confirmed again", async () => {
            const handler = container.get(RECORD_PURCHASE_HANDLER);
            await handler.handle(recordPurchase(fullItemDetails()));
            const recorded = await factsRecorded();

            await handler.handle(recordPurchase(fullItemDetails()));

            expect(await factsRecorded()).toEqual(recorded);
        });

        it.each([receivingRecord, tradeLockedRecord, cancelledRecord])(
            "Should describe the item of a record opened long before, whatever its status",
            async (recordedBefore) => {
                const { status } = (await saved(container, recordedBefore())).toPrimitives();

                await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase(fullItemDetails()));

                const [row] = await projectionOf(container);
                expect(row).toMatchObject({ status, ...fullItemDetails() });
            },
        );
    });

    describe("logging the origin it decides", () => {
        const originLogged = () => logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.ORIGIN_DECIDED)[0]?.fields;

        it("Should log a bot origin because one of its attempts explains the price", async () => {
            await attempted(OUTBID_BOT_CENTS);
            await attempted(PURCHASE_CENTS);

            await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

            expect(originLogged()).toEqual({
                accountId: ACCOUNT_ID,
                depositId: BOUGHT_DEPOSIT_ID,
                purchaseId: PURCHASE_ID,
                purchaseCents: PURCHASE_CENTS,
                origin: TradeRecordOrigin.BOT,
                reason: "bot_attempt_matches",
                attempts: [
                    { kind: "bid", valueCents: OUTBID_BOT_CENTS },
                    { kind: "bid", valueCents: PURCHASE_CENTS },
                ],
            });
        });

        it("Should log a manual origin because no attempt matches the price paid", async () => {
            await attempted(OUTBID_BOT_CENTS);

            await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

            expect(originLogged()).toMatchObject({
                origin: TradeRecordOrigin.MANUAL,
                reason: "no_attempt_matches_price",
            });
        });

        it("Should log a manual origin because the bot never tried to buy the deposit", async () => {
            await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

            expect(originLogged()).toMatchObject({ origin: TradeRecordOrigin.MANUAL, reason: "no_bot_attempt" });
        });
    });
});
