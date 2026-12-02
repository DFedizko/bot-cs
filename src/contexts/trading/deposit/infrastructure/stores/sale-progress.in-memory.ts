import type { SaleHold, SaleProgress } from "../../application/sale-progress";

export class SaleProgressInMemory implements SaleProgress {
    private readonly saleHolds = new Map<number, number>();
    private readonly sentOffers = new Map<number, string>();
    private readonly claimedMarkings = new Set<number>();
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

    claimMarking(depositId: number): boolean {
        return this.claim(this.claimedMarkings, depositId);
    }

    releaseMarking(depositId: number): void {
        this.claimedMarkings.delete(depositId);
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
