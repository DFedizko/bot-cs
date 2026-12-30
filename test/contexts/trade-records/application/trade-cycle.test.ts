import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { alertsOf } from "@/__builders__/alerts.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import type { Event } from "@/packages/building-blocks/event";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADE_RECORD_TIMER,
    TRADE_RECORDS_PROJECTION_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import type { TimerFakeAdapter } from "@/packages/external/scheduling/timer.fake-adapter";
import { tradeCycleFacts } from "./__mocks__/trade-cycle-facts.mock";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    CREDITED_AT,
    LISTED_REFERENCE_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    REFERENCE_CENTS,
    SALE_REFERENCE_CENTS,
    BOUGHT_DEPOSIT_ID,
} from "../domain/trade-record/__builders__/trade-record-history.builder";

const PROFIT_CENTS = 150;
const RETURN_BPS = 1500;
const UNKNOWN_PURCHASE_ID = 1;
const SALE_ATTEMPTS = 10;
const DAILY_RETURN_PPM = 9827;
const RECOMMENDED_COINS = 3.28;
const PRODUCTION_ACCOUNT_ID = 9000002;
const BOT_PURCHASE = { purchaseId: 90000003, depositId: 900000005 };
const MANUAL_PURCHASE = { purchaseId: 90000004, depositId: 900000006 };
const OUTBID_GAP_CENTS = 50;

const botBid = (depositId: number, bidCents: number) =>
    new PurchaseAttemptedEvent({
        accountId: PRODUCTION_ACCOUNT_ID,
        depositId,
        kind: PurchaseAttemptKind.BID,
        valueCents: bidCents,
    });

const confirmed = ({ purchaseId, depositId }: typeof BOT_PURCHASE) =>
    new PurchaseConfirmedEvent({
        accountId: PRODUCTION_ACCOUNT_ID,
        purchaseId,
        depositId,
        marketHashName: MARKET_HASH_NAME,
        priceCents: PURCHASE_CENTS,
        recommendedPriceCents: null,
        wearFloat: null,
        itemDetails: itemDetails(),
        reportedAt: BOUGHT_AT,
    });

const originsByPurchase = async () =>
    Object.fromEntries(
        (await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).map((row) => [row.purchaseId, row.origin]),
    );

const purchaseInCoins = () =>
    new PurchaseConfirmedEvent({
        accountId: ACCOUNT_ID,
        purchaseId: PURCHASE_ID,
        depositId: BOUGHT_DEPOSIT_ID,
        marketHashName: MARKET_HASH_NAME,
        priceCents: PURCHASE_CENTS,
        recommendedPriceCents: RECOMMENDED_COINS,
        wearFloat: null,
        itemDetails: itemDetails(),
        reportedAt: BOUGHT_AT,
    });

const record = async (facts: Event<unknown>[]) => {
    const listeners = container
        .getAll(ASYNC_EVENT_LISTENER)
        .filter((listener) => listener instanceof DeferredCommandListener);
    await Promise.all(
        facts.flatMap((fact) =>
            listeners.filter((listener) => listener.subscribedTo() === fact.name).map((listener) => listener.on(fact)),
        ),
    );
    await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();
};

const recordInOrder = (facts: Event<unknown>[]) =>
    facts.reduce<Promise<void>>((previous, fact) => previous.then(() => record([fact])), Promise.resolve());

let container: Container;

describe("Recording a trade cycle", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should credit the trade with its final profit and return", async () => {
        await recordInOrder(tradeCycleFacts());

        const [row] = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
        expect(row).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            profitCents: PROFIT_CENTS,
            returnBps: RETURN_BPS,
            cycleTimeMs: CREDITED_AT - BOUGHT_AT,
            dailyReturnPpm: DAILY_RETURN_PPM,
        });
    });

    it("Should keep the reference price of each moment: bought, listed and sold", async () => {
        await recordInOrder(tradeCycleFacts());

        const [row] = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
        expect(row).toMatchObject({
            purchaseReferenceCents: REFERENCE_CENTS,
            listedReferenceCents: LISTED_REFERENCE_CENTS,
            saleReferenceCents: SALE_REFERENCE_CENTS,
        });
    });

    it("Should record nothing more when every fact of the cycle arrives twice", async () => {
        await recordInOrder(tradeCycleFacts());
        const recorded = await container.get(TRADE_RECORD_EVENTS_DAO).readAll();

        await recordInOrder(tradeCycleFacts());

        expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toEqual(recorded);
    });

    it("Should set aside a fact it can never record, with the reason", async () => {
        const receipt = new ItemReceivedEvent({
            accountId: ACCOUNT_ID,
            purchaseId: UNKNOWN_PURCHASE_ID,
            tradeLockEndsAt: null,
            steamOfferId: null,
        });

        await record([receipt]);

        const [failed] = await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
        expect(failed).toMatchObject({
            eventName: ItemReceivedEvent.EVENT_NAME,
            error: `No trade record has purchase id ${UNKNOWN_PURCHASE_ID} yet`,
        });
    });

    it("Should retry a sale seen before its record exists with backoff, then set it aside", async () => {
        const sale = tradeCycleFacts().find((fact) => fact.name === ItemSoldEvent.EVENT_NAME)!;

        await record([sale]);

        const [failed] = await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
        const timer = container.get(TRADE_RECORD_TIMER) as TimerFakeAdapter;
        expect(failed).toMatchObject({ eventName: ItemSoldEvent.EVENT_NAME, attempts: SALE_ATTEMPTS });
        expect(timer.delays.filter((delay) => delay > 0)).toHaveLength(SALE_ATTEMPTS - 1);
    });

    it("Should set aside a purchase whose recommended price is in coins instead of coin cents", async () => {
        await record([purchaseInCoins()]);

        const [failed] = await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
        expect(failed).toMatchObject({ eventName: PurchaseConfirmedEvent.EVENT_NAME });
    });

    it("Should alert a purchase whose recommended price is in coins", async () => {
        await record([purchaseInCoins()]);

        expect(alertsOf(container, TRADE_RECORD_ALERT).map(({ event }) => event)).toContain(
            TRADE_RECORD_LOG_EVENTS.FACT_FAILED,
        );
    });

    it("Should store nothing of a purchase whose recommended price is in coins", async () => {
        await record([purchaseInCoins()]);

        expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toEqual([]);
    });

    it("Should record as the bot's only the purchase won at the bot's bid", async () => {
        const attempt = botBid(BOT_PURCHASE.depositId, PURCHASE_CENTS);

        await recordInOrder([attempt, confirmed(BOT_PURCHASE), confirmed(MANUAL_PURCHASE)]);

        expect(await originsByPurchase()).toEqual({
            [BOT_PURCHASE.purchaseId]: TradeRecordOrigin.BOT,
            [MANUAL_PURCHASE.purchaseId]: TradeRecordOrigin.MANUAL,
        });
    });

    it("Should record as manual a purchase the person won after outbidding the bot", async () => {
        const attempt = botBid(BOT_PURCHASE.depositId, PURCHASE_CENTS - OUTBID_GAP_CENTS);

        await recordInOrder([attempt, confirmed(BOT_PURCHASE)]);

        expect(await originsByPurchase()).toEqual({ [BOT_PURCHASE.purchaseId]: TradeRecordOrigin.MANUAL });
    });
});
