export interface FailedPurchasesDao {
    holds(purchaseId: number): Promise<boolean>;
}
