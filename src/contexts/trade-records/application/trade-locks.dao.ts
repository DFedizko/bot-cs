export type DatedTradeLock = { purchaseId: number; endsAt: number };

export interface TradeLocksDao extends TradeLocksDao.FindWithoutEnd, TradeLocksDao.FindEndingUntil {}

export namespace TradeLocksDao {
    export interface FindWithoutEnd {
        findWithoutEnd(accountId: number): Promise<number[]>;
    }

    export interface FindEndingUntil {
        findEndingUntil(accountId: number, until: number): Promise<DatedTradeLock[]>;
    }
}
