import { Delivery, type DeliveryProps } from "@/contexts/delivery/domain/delivery/delivery";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";

export const TRADE_ID = 26124023;
export const TRADE_OFFER_ID = 298883412;
export const ACCOUNT_ID = 303119;
export const ASSET_ID = "34511548711";
export const MARKET_NAME = "AK-47 | Redline (Field-Tested)";
export const CASE_NAME = "Dreams & Nightmares Case";
export const SELLER_STEAM_ID = "76561198006409530";

export const deliveryProps = (overrides: Partial<DeliveryProps> = {}): DeliveryProps => ({
    tradeId: TRADE_ID,
    tradeOfferId: TRADE_OFFER_ID,
    accountId: ACCOUNT_ID,
    expectedItem: { assetId: ASSET_ID, marketName: MARKET_NAME, appId: CS_APP_ID },
    sellerSteamId: SELLER_STEAM_ID,
    ...overrides,
});

export const caseItem = (assetId = ASSET_ID): DeliveryProps["expectedItem"] => ({
    assetId,
    marketName: CASE_NAME,
    appId: CS_APP_ID,
});

export const delivery = (overrides: Partial<DeliveryProps> = {}): Delivery => Delivery.start(deliveryProps(overrides));

export const awaitingDelivery = (overrides: Partial<DeliveryProps> = {}): Delivery => {
    const started = delivery(overrides);
    started.pullDomainEvents();
    return started;
};

export const acceptedDelivery = (offerId: string, needsConfirmation: boolean): Delivery => {
    const accepted = awaitingDelivery();
    accepted.acceptOffer(offerId, needsConfirmation);
    accepted.pullDomainEvents();
    return accepted;
};

export const confirmedDelivery = (offerId: string): Delivery => {
    const confirmed = acceptedDelivery(offerId, false);
    confirmed.confirm();
    confirmed.pullDomainEvents();
    return confirmed;
};

export const receivedDelivery = (offerId: string): Delivery => {
    const received = confirmedDelivery(offerId);
    received.markReceived();
    received.pullDomainEvents();
    return received;
};
