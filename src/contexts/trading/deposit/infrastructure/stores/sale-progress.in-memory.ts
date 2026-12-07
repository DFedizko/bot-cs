import type { SaleHold, SaleProgress } from "../../application/sale-progress";

export class SaleProgressInMemory implements SaleProgress {
    private readonly saleHolds = new Map<number, number>();
    private readonly sentOffers = new Map<number, string>();
    private readonly claimedMarkings = new Set<string>();
    private readonly claimedCredits = new Set<number>();
    private readonly claimedAlerts = new Set<string>();

    claimSale(depositId: number, { now, holdUntil }: SaleHold): boolean {
        const currentHold = this.saleHolds.get(depositId);
        if (currentHold !== undefined && now < currentHold) return false;
        this.saleHolds.set(depositId, holdUntil);
        return true;
    }

    releaseSale(depositId: number): void {
        this.saleHolds.delete(depositId);
    }

    recordOfferSent(depositId: number, tradeOfferId: string): void {
        this.sentOffers.set(depositId, tradeOfferId);
    }

    sentOfferOf(depositId: number): string | undefined {
        return this.sentOffers.get(depositId);
    }

    claimMarking(depositId: number, tradeOfferId: string): boolean {
        return this.claim(this.claimedMarkings, this.markingKey(depositId, tradeOfferId));
    }

    private markingKey(depositId: number, tradeOfferId: string): string {
        return `${depositId}:${tradeOfferId}`;
    }

    releaseMarking(depositId: number, tradeOfferId: string): void {
        this.claimedMarkings.delete(this.markingKey(depositId, tradeOfferId));
    }

    claimCredit(depositId: number): boolean {
        return this.claim(this.claimedCredits, depositId);
    }

    releaseCredit(depositId: number): void {
        this.claimedCredits.delete(depositId);
    }

    claimAlert(key: string): boolean {
        return this.claim(this.claimedAlerts, key);
    }

    private claim<T>(claimed: Set<T>, key: T): boolean {
        if (claimed.has(key)) return false;
        claimed.add(key);
        return true;
    }
}
