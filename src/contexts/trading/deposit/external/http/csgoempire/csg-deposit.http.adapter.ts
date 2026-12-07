import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { CsgDepositHttp } from "../../../infrastructure/http/csgoempire/csg-deposit.http";
import type { CancelDeposit } from "../../../infrastructure/http/csgoempire/cancel-deposit";
import type { CreateDeposit } from "../../../infrastructure/http/csgoempire/create-deposit";
import type { GetActiveTrades } from "../../../infrastructure/http/csgoempire/get-active-trades";
import type { GetDepositStatus } from "../../../infrastructure/http/csgoempire/get-deposit-status";
import type { GetInventory } from "../../../infrastructure/http/csgoempire/get-inventory";
import type { GetTrade } from "../../../infrastructure/http/csgoempire/get-trade";
import type { MarkDepositSent } from "../../../infrastructure/http/csgoempire/mark-deposit-sent";
import type { SellDepositNow } from "../../../infrastructure/http/csgoempire/sell-deposit-now";
import type { UpdateDepositPrice } from "../../../infrastructure/http/csgoempire/update-deposit-price";

const DEPOSIT_PATH = "/trading/deposit";
const ACTIVE_TRADES_PATH = "/trading/user/trades";
const INVENTORY_PATH = "/trading/user/inventory";

export class CsgDepositHttpAdapter implements CsgDepositHttp {
    constructor(private readonly httpClient: HttpClient) {}

    createDeposit(request: CreateDeposit.Request): Promise<CreateDeposit.Response> {
        return this.httpClient.post<CreateDeposit.Response, CreateDeposit.Request>(DEPOSIT_PATH, { body: request });
    }

    getDepositStatus(request: GetDepositStatus.Request): Promise<GetDepositStatus.Response> {
        return this.httpClient.get<GetDepositStatus.Response>(`${DEPOSIT_PATH}/status/${request.trackingCode}`);
    }

    updatePrice({ depositIdOrAssetId, coin_value }: UpdateDepositPrice.Request): Promise<UpdateDepositPrice.Response> {
        return this.httpClient.patch<UpdateDepositPrice.Response, UpdateDepositPrice.Body>(
            `${DEPOSIT_PATH}/${depositIdOrAssetId}`,
            { body: { coin_value } },
        );
    }

    cancelDeposit(request: CancelDeposit.Request): Promise<CancelDeposit.Response> {
        return this.httpClient.post<CancelDeposit.Response>(`${DEPOSIT_PATH}/${request.deposit_id}/cancel`);
    }

    sellNow(request: SellDepositNow.Request): Promise<SellDepositNow.Response> {
        return this.httpClient.post<SellDepositNow.Response>(`${DEPOSIT_PATH}/${request.deposit_id}/sell`);
    }

    markAsSent(request: MarkDepositSent.Request): Promise<MarkDepositSent.Response> {
        return this.httpClient.post<MarkDepositSent.Response>(`${DEPOSIT_PATH}/${request.deposit_id}/sent`);
    }

    getActiveTrades(): Promise<GetActiveTrades.Response> {
        return this.httpClient.get<GetActiveTrades.Response>(ACTIVE_TRADES_PATH);
    }

    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        return this.httpClient.get<GetTrade.Response | GetTrade.NotFoundResponse>(
            `/trading/user/trade/${request.depositId}/${request.type}`,
        );
    }

    getInventory(): Promise<GetInventory.Response> {
        return this.httpClient.get<GetInventory.Response>(INVENTORY_PATH);
    }
}
