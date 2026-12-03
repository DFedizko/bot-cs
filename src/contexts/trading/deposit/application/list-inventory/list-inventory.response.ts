import type { Paginated } from "@/packages/building-blocks/paginated";

export type InventoryItemDto = {
    itemId: number;
    assetId: string;
    marketHashName: string;
    marketValue: number;
    wear: number;
    iconUrl: string;
};

export type ListInventoryResponse = Paginated<InventoryItemDto>;
