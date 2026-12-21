export type PurchaseAttempt = { accountId: number; depositId: number; bidCents: number | null; attemptedAt: number };

export interface PurchaseAttemptsDao extends PurchaseAttemptsDao.Remember, PurchaseAttemptsDao.FindAll {}

export namespace PurchaseAttemptsDao {
    export interface Remember {
        remember(attempt: PurchaseAttempt): Promise<void>;
    }

    export interface FindAll {
        findAll(accountId: number, depositId: number): Promise<PurchaseAttempt[]>;
    }
}
