export type TrackedDelivery = {
    tradeId: number;
    accountId: number;
    itemName?: string;
    sentAt?: number;
    expiresAt?: number;
};

export interface DeliveryTrackers {
    track(delivery: TrackedDelivery): boolean;
    untrack(delivery: TrackedDelivery): boolean;
}
