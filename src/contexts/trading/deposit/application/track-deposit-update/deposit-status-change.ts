export type DepositStatusChange = {
    accountId: number;
    depositId: number;
    status?: number;
    statusMessage?: string;
    coinValue?: number;
    raw: Record<string, unknown>;
};
