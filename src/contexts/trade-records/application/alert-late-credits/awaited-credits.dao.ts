export type AwaitedCredit = {
    tradeRecordId: string;
    marketHashName: string;
    depositId: number;
    soldAt: number;
    reversalWindowEndsAt: number | null;
};

export interface AwaitedCreditsDao {
    findAwaited(accountId: number): Promise<AwaitedCredit[]>;
}
