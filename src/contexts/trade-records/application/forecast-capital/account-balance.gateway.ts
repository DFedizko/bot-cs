export interface AccountBalanceGateway {
    freeBalanceOf(accountId: number): Promise<number>;
}
