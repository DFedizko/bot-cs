export type DepositStatusChange = {
    accountId: number;
    depositId: number;
    status?: number;
    statusMessage?: string;
    coinValue?: number;
    assetId?: string;
    marketName?: string;
    reversalWindowEndsAt?: number;
    reportedAt?: number;
    raw: Record<string, unknown>;
};
