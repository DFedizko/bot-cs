export type JournalVerdict = { offerId: string; accepted: boolean; reasons: readonly string[] };

export interface DeliveryJournal {
    started(tradeId: number): void;
    checked(tradeId: number, verdicts: readonly JournalVerdict[]): void;
    accepted(tradeId: number, offerId: string): void;
    rateLimited(tradeId: number): void;
    checkFailed(tradeId: number): void;
    ended(tradeId: number, accountId: number, outcome: string): void;
}
