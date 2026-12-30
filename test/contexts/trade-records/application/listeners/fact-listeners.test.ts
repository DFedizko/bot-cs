import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { itemInspection } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { ItemInspectedEvent } from "@/contexts/shared-kernel/events/item-inspected.event";
import { RecordInspectionCommand } from "@/contexts/trade-records/application/record-inspection/record-inspection.command";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_LISTENER, COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { TRADE_RECORD_COMMAND_QUEUE } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Event } from "@/packages/building-blocks/event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { RecordReceiptCommand } from "@/contexts/trade-records/application/record-receipt/record-receipt.command";
import { RecordListingCommand } from "@/contexts/trade-records/application/record-listing/record-listing.command";
import { RecordSaleCommand } from "@/contexts/trade-records/application/record-sale/record-sale.command";
import { RecordDeliveryCommand } from "@/contexts/trade-records/application/record-delivery/record-delivery.command";
import { RecordReversalWindowCommand } from "@/contexts/trade-records/application/record-reversal-window/record-reversal-window.command";
import { RecordCreditCommand } from "@/contexts/trade-records/application/record-credit/record-credit.command";
import { RecordDepositEndingCommand } from "@/contexts/trade-records/application/record-deposit-ending/record-deposit-ending.command";
import type { Command } from "@/packages/building-blocks/command";

const BOUGHT_DEPOSIT_ID = 900000005;

const ACCOUNT_ID = 303119;
const PURCHASE_ID = 900000017;
const DEPOSIT_ID = 900000001;
const ASSET_ID = "90000000104";
const NAME = "AK-47 | Redline (Field-Tested)";
const AT = Date.parse("2026-12-09T12:00:00.000Z");
const OFFER_ID = "7712345678";
const CENTS = 1200;
const RECOMMENDED_CENTS = 1130;
const REPORTED_AT = Date.parse("2026-12-09T11:59:00.000Z");
const ENDS_AT = Date.parse("2026-12-16T12:00:00.000Z");

const at = <T extends Event<unknown>>(event: T): T => Object.assign(event, { ocurredAt: new Date(AT) });

const CASES: [string, Event<unknown>, Command][] = [
    [
        "a confirmed purchase",
        new PurchaseConfirmedEvent({
            accountId: ACCOUNT_ID,
            purchaseId: PURCHASE_ID,
            depositId: BOUGHT_DEPOSIT_ID,
            marketHashName: NAME,
            priceCents: CENTS,
            recommendedPriceCents: null,
            wearFloat: null,
            itemDetails: itemDetails(),
            reportedAt: null,
        }),
        new RecordPurchaseCommand({
            accountId: ACCOUNT_ID,
            purchaseId: PURCHASE_ID,
            depositId: BOUGHT_DEPOSIT_ID,
            marketHashName: NAME,
            purchaseCents: CENTS,
            purchaseReferenceCents: null,
            wearFloat: null,
            itemDetails: itemDetails(),
            at: AT,
        }),
    ],
    [
        "a received item",
        new ItemReceivedEvent({
            accountId: ACCOUNT_ID,
            purchaseId: PURCHASE_ID,
            tradeLockEndsAt: null,
            steamOfferId: OFFER_ID,
        }),
        new RecordReceiptCommand({ purchaseId: PURCHASE_ID, tradeLockEndsAt: null, steamOfferId: OFFER_ID, at: AT }),
    ],
    [
        "an inspected item",
        new ItemInspectedEvent({ accountId: ACCOUNT_ID, purchaseId: PURCHASE_ID, ...itemInspection() }),
        new RecordInspectionCommand({ purchaseId: PURCHASE_ID, inspection: itemInspection(), at: AT }),
    ],
    [
        "a deposited item",
        new ItemDepositedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            marketHashName: NAME,
            priceCents: CENTS,
            recommendedCents: RECOMMENDED_CENTS,
            reportedAt: null,
        }),
        new RecordListingCommand({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            marketHashName: NAME,
            listedCents: CENTS,
            listedReferenceCents: RECOMMENDED_CENTS,
            at: AT,
        }),
    ],
    [
        "a sold item",
        new ItemSoldEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            appId: 730,
            marketHashName: NAME,
            buyerSteamId: "76561201960265729",
            tradeUrl: "https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=t",
            deadline: "2026-12-09T13:00:00.000Z",
            coinValue: CENTS,
            recommendedCents: RECOMMENDED_CENTS,
            reportedAt: null,
        }),
        new RecordSaleCommand({
            depositId: DEPOSIT_ID,
            saleCents: CENTS,
            saleReferenceCents: RECOMMENDED_CENTS,
            at: AT,
        }),
    ],
    [
        "an accepted sale offer",
        new SaleOfferAcceptedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            tradeOfferId: OFFER_ID,
            reportedAt: null,
        }),
        new RecordDeliveryCommand({ depositId: DEPOSIT_ID, at: AT }),
    ],
    [
        "a cancelled sale offer",
        new SaleOfferCancelledEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            tradeOfferId: OFFER_ID,
            reason: SaleCancellationReason.CANCELLED_BY_UNKNOWN_PARTY,
            reportedAt: null,
        }),
        new RecordDepositEndingCommand({ depositId: DEPOSIT_ID, ending: DepositEnding.CANCELLED, at: AT }),
    ],
    [
        "a reversible deposit",
        new DepositReversibleEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            reversalWindowEndsAt: ENDS_AT,
            reportedAt: null,
        }),
        new RecordReversalWindowCommand({ depositId: DEPOSIT_ID, endsAt: ENDS_AT, at: AT }),
    ],
    [
        "a credited deposit",
        new DepositCreditedEvent({ accountId: ACCOUNT_ID, depositId: DEPOSIT_ID, coinValue: CENTS, reportedAt: null }),
        new RecordCreditCommand({ depositId: DEPOSIT_ID, creditedCents: CENTS, at: AT }),
    ],
    [
        "an ended deposit",
        new DepositEndedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            ending: DepositEnding.REVERSED,
            reportedAt: null,
        }),
        new RecordDepositEndingCommand({ depositId: DEPOSIT_ID, ending: DepositEnding.REVERSED, at: AT }),
    ],
];

const REPORTED_CASES: [string, Event<unknown>, Command][] = [
    [
        "an ended deposit",
        new DepositEndedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            ending: DepositEnding.REVERSED,
            reportedAt: REPORTED_AT,
        }),
        new RecordDepositEndingCommand({ depositId: DEPOSIT_ID, ending: DepositEnding.REVERSED, at: REPORTED_AT }),
    ],
    [
        "a sold item",
        new ItemSoldEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            appId: 730,
            marketHashName: NAME,
            buyerSteamId: "76561201960265729",
            tradeUrl: "https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=t",
            deadline: "2026-12-09T13:00:00.000Z",
            coinValue: CENTS,
            recommendedCents: RECOMMENDED_CENTS,
            reportedAt: REPORTED_AT,
        }),
        new RecordSaleCommand({
            depositId: DEPOSIT_ID,
            saleCents: CENTS,
            saleReferenceCents: RECOMMENDED_CENTS,
            at: REPORTED_AT,
        }),
    ],
    [
        "an accepted sale offer",
        new SaleOfferAcceptedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            tradeOfferId: OFFER_ID,
            reportedAt: REPORTED_AT,
        }),
        new RecordDeliveryCommand({ depositId: DEPOSIT_ID, at: REPORTED_AT }),
    ],
    [
        "a cancelled sale offer",
        new SaleOfferCancelledEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            tradeOfferId: OFFER_ID,
            reason: SaleCancellationReason.CANCELLED_BY_UNKNOWN_PARTY,
            reportedAt: REPORTED_AT,
        }),
        new RecordDepositEndingCommand({ depositId: DEPOSIT_ID, ending: DepositEnding.CANCELLED, at: REPORTED_AT }),
    ],
];

const listenerOf = (event: Event<unknown>) =>
    container
        .getAll(ASYNC_EVENT_LISTENER)
        .filter((listener) => listener.subscribedTo() === event.name)
        .find((listener) => listener.constructor.name.includes("Record"))!;

let container: Container;

describe("Trade record fact listeners", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(CASES)("Should record %s through its own command", async (_fact, event, command) => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await listenerOf(at(event)).on(event);
        await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();

        expect(dispatchSpy).toHaveBeenCalledWith(command);
    });

    it.each(CASES)("Should only enqueue %s and return before recording it", (_fact, event) => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        void listenerOf(at(event)).on(event);

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it.each(REPORTED_CASES)(
        "Should date %s when the marketplace reported it, not when the bot saw it",
        async (_fact, event, command) => {
            const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

            await listenerOf(at(event)).on(event);
            await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();

            expect(dispatchSpy).toHaveBeenCalledWith(command);
        },
    );
});
