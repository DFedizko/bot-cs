import type { Paginated } from "@/packages/building-blocks/paginated";
import type { MaxForPrimitives } from "../../domain/wanted-item/max-for/max-for";
import type { CatalogDetailsDto } from "./catalog-details.gateway";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";

export type WantedItemDto = {
    name: string;
    maxFor: MaxForPrimitives;
    enabled: boolean;
    addedAt: string;
    catalog: CatalogDetailsDto | null;
};

export type WantedItemCounts = {
    all: number;
    enabled: number;
    disabled: number;
};

export type ListWantedItemsResponse = Paginated<WantedItemDto> & {
    readonly counts: WantedItemCounts;
    readonly currency?: UserCurrency;
};
