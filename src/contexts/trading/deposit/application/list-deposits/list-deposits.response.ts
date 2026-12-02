import type { Paginated } from "@/packages/building-blocks/paginated";

export type DepositDto = {
    depositId: number;
    itemId: number;
    marketHashName: string;
    coinValue: number;
    status: number;
    statusMessage: string | null;
    deadline: string | null;
};

export type ListDepositsResponse = Paginated<DepositDto>;
