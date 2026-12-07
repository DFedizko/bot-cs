export type AccountSnapshotDTO = {
    accountId: number;
    name: string;
    balance: number;
};

export interface AccountSnapshotGateway {
    current(): Promise<AccountSnapshotDTO>;
}
