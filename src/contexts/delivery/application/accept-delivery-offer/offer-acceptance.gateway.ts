export const ACCEPT_OUTCOME = {
    ACCEPTED: "accepted",
    NEEDS_CONFIRMATION: "needs_confirmation",
    ON_HOLD: "on_hold",
    TRADE_BANNED: "trade_banned",
} as const;

export type AcceptOutcome = (typeof ACCEPT_OUTCOME)[keyof typeof ACCEPT_OUTCOME];

export interface OfferAcceptanceGateway {
    accept(accountId: number, offerId: string, tradeId: number): Promise<AcceptOutcome>;
    findOutcome(accountId: number, offerId: string, tradeId: number): Promise<AcceptOutcome | undefined>;
}
