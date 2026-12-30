import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";

export interface ItemInspectionGateway {
    inspect(accountId: number, steamOfferId: string): Promise<ItemInspection | undefined>;
}
