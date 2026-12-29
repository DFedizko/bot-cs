export type DepositStatusChange = {
    accountId: number;
    depositId: number;
    status?: number;
    statusMessage?: string;
    coinValue?: number;
    recommendedCents?: number | null;
    assetId?: string;
    marketName?: string;
    reversalWindowEndsAt?: number;
    reportedAt?: number;
    raw: Record<string, unknown>;
};
