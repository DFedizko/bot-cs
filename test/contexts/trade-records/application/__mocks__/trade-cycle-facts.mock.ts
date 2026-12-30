import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Event } from "@/packages/building-blocks/event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import {
    ACCOUNT_ID,
    ASSET_ID,
    BOUGHT_AT,
    CREDITED_AT,
    CREDITED_CENTS,
    DELIVERED_AT,
    DEPOSIT_ID,
    LISTED_AT,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    RECEIVED_AT,
    REFERENCE_CENTS,
    REVERSAL_WINDOW_ENDS_AT,
    REVERSIBLE_AT,
    SALE_CENTS,
    SALE_REFERENCE_CENTS,
    SOLD_AT,
    WEAR_FLOAT,
    BOUGHT_DEPOSIT_ID,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";

const CS_APP_ID = 730;
const OFFER_ID = "7712345678";

const at = <TEvent extends Event<unknown>>(event: TEvent, time: number): TEvent =>
    Object.assign(event, { ocurredAt: new Date(time) });

export const tradeCycleFacts = (): Event<unknown>[] => [
    at(
        new PurchaseConfirmedEvent({
            accountId: ACCOUNT_ID,
            purchaseId: PURCHASE_ID,
            depositId: BOUGHT_DEPOSIT_ID,
            marketHashName: MARKET_HASH_NAME,
            priceCents: PURCHASE_CENTS,
            recommendedPriceCents: REFERENCE_CENTS,
            wearFloat: WEAR_FLOAT,
            itemDetails: itemDetails(),
            reportedAt: null,
        }),
        BOUGHT_AT,
    ),
    at(
        new ItemReceivedEvent({
            accountId: ACCOUNT_ID,
            purchaseId: PURCHASE_ID,
            tradeLockEndsAt: null,
            steamOfferId: null,
        }),
        RECEIVED_AT,
    ),
    at(
        new ItemDepositedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            marketHashName: MARKET_HASH_NAME,
            priceCents: LISTED_CENTS,
            recommendedCents: LISTED_REFERENCE_CENTS,
            reportedAt: null,
        }),
        LISTED_AT,
    ),
    at(
        new ItemSoldEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            appId: CS_APP_ID,
            marketHashName: MARKET_HASH_NAME,
            buyerSteamId: "76561201960265729",
            tradeUrl: "https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=t",
            deadline: new Date(SOLD_AT).toISOString(),
            coinValue: SALE_CENTS,
            recommendedCents: SALE_REFERENCE_CENTS,
            reportedAt: null,
        }),
        SOLD_AT,
    ),
    at(
        new SaleOfferAcceptedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            tradeOfferId: OFFER_ID,
            reportedAt: null,
        }),
        DELIVERED_AT,
    ),
    at(
        new DepositReversibleEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            reversalWindowEndsAt: REVERSAL_WINDOW_ENDS_AT,
            reportedAt: null,
        }),
        REVERSIBLE_AT,
    ),
    at(
        new DepositCreditedEvent({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            coinValue: CREDITED_CENTS,
            reportedAt: null,
        }),
        CREDITED_AT,
    ),
];
