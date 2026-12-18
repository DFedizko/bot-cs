export interface AccountBalanceGateway {
    totalOf(accountId: number): Promise<number>;
}
