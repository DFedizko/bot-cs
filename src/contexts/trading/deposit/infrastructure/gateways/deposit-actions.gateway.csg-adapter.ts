import type { DepositActionsGateway, DepositItemDTO } from "../../application/deposit-actions.gateway";
import type { CsgDepositHttp } from "../http/csgoempire/csg-deposit.http";
import { CsgErrorClassifier } from "./csg-error.classifier";

export class DepositActionsGatewayCsgAdapter implements DepositActionsGateway {
    constructor(private readonly http: CsgDepositHttp) {}

    async deposit(items: DepositItemDTO[]): Promise<void> {
        const request = { items: items.map(({ itemId, coinValue }) => ({ id: itemId, coin_value: coinValue })) };
        await CsgErrorClassifier.guard("deposit the items", () => this.http.createDeposit(request));
    }

    async updatePrice(depositId: number, coinValue: number): Promise<void> {
        const request = { depositIdOrAssetId: depositId, coin_value: coinValue };
        await CsgErrorClassifier.guard(`update the price of deposit ${depositId}`, () =>
            this.http.updatePrice(request),
        );
    }

    async cancel(depositId: number): Promise<void> {
        const request = { deposit_id: depositId };
        await CsgErrorClassifier.guard(`cancel deposit ${depositId}`, () => this.http.cancelDeposit(request));
    }

    async sellNow(depositId: number): Promise<void> {
        const request = { deposit_id: depositId };
        await CsgErrorClassifier.guard(`sell deposit ${depositId} now`, () => this.http.sellNow(request));
    }

    async markAsSent(depositId: number): Promise<void> {
        const request = { deposit_id: depositId };
        await CsgErrorClassifier.guard(`mark deposit ${depositId} as sent`, () => this.http.markAsSent(request));
    }
}
