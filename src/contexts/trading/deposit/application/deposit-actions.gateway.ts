export type DepositItemDTO = {
    itemId: number;
    coinValue: number;
};

export interface DepositActionsGateway {
    deposit(items: DepositItemDTO[]): Promise<void>;
    updatePrice(depositId: number, coinValue: number): Promise<void>;
    cancel(depositId: number): Promise<void>;
    sellNow(depositId: number): Promise<void>;
    markAsSent(depositId: number): Promise<void>;
}
