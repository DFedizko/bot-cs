export type SaleHold = { now: number; holdUntil: number };

export interface SaleProgress {
    claimSale(depositId: number, hold: SaleHold): boolean;
    releaseSale(depositId: number): void;
    recordOfferSent(depositId: number, tradeOfferId: string): void;
    sentOfferOf(depositId: number): string | undefined;
    claimMarking(depositId: number): boolean;
    releaseMarking(depositId: number): void;
    claimCredit(depositId: number): boolean;
    releaseCredit(depositId: number): void;
    claimAlert(key: string): boolean;
}
