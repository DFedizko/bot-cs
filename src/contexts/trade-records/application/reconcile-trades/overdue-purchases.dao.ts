export interface OverduePurchasesDao {
    findOverdue(accountId: number, boughtBefore: number): Promise<number[]>;
}
