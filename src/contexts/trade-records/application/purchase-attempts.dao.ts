export type PurchaseAttempt = { accountId: number; depositId: number; attemptedAt: number };

export interface PurchaseAttemptsDao extends PurchaseAttemptsDao.Remember, PurchaseAttemptsDao.Holds {}

export namespace PurchaseAttemptsDao {
    export interface Remember {
        remember(attempt: PurchaseAttempt): Promise<void>;
    }

    export interface Holds {
        holds(accountId: number, depositId: number): Promise<boolean>;
    }
}
