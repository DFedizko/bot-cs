import type { BotAttemptKind } from "../domain/trade-record/bot-attempt";

export type PurchaseAttempt = {
    accountId: number;
    depositId: number;
    kind: BotAttemptKind;
    valueCents: number | null;
    attemptedAt: number;
};

export interface PurchaseAttemptsDao extends PurchaseAttemptsDao.Remember, PurchaseAttemptsDao.FindAll {}

export namespace PurchaseAttemptsDao {
    export interface Remember {
        remember(attempt: PurchaseAttempt): Promise<void>;
    }

    export interface FindAll {
        findAll(accountId: number, depositId: number): Promise<PurchaseAttempt[]>;
    }
}
