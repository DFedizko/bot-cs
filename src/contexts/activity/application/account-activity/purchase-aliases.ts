import { BoundedMap } from "./bounded-map";

export class PurchaseAliases {
    private static readonly LIMIT = 2_000;
    private readonly itemIds = new BoundedMap<string>(PurchaseAliases.LIMIT);

    static idOf(purchaseId: number): string {
        return `purchase-${purchaseId}`;
    }

    resolve(itemId: string): string {
        return this.itemIds.get(itemId) ?? itemId;
    }

    link(alias: string, itemId: string): void {
        this.itemIds.set(alias, itemId);
    }
}
