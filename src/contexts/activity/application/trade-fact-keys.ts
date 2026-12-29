export class TradeFactKeys {
    static ofPurchase(purchaseId: number, step: string): string {
        return `purchase:${purchaseId}:${step}`;
    }

    static ofDeposit(depositId: number, step: string): string {
        return `deposit:${depositId}:${step}`;
    }
}
