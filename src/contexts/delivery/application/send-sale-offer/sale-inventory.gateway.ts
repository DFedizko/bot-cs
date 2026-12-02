import type { SaleItem } from "../../domain/sale-offer/sale-item";

export interface SaleInventoryGateway {
    holdsTradable(accountId: number, item: SaleItem): Promise<boolean>;
}
