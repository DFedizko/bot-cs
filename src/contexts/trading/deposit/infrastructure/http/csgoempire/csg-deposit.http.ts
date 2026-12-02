import type { CancelDeposit } from "./cancel-deposit";
import type { CreateDeposit } from "./create-deposit";
import type { GetActiveTrades } from "./get-active-trades";
import type { GetDepositStatus } from "./get-deposit-status";
import type { GetInventory } from "./get-inventory";
import type { GetTrade } from "./get-trade";
import type { MarkDepositSent } from "./mark-deposit-sent";
import type { SellDepositNow } from "./sell-deposit-now";
import type { UpdateDepositPrice } from "./update-deposit-price";

export interface CsgDepositHttp {
    createDeposit(request: CreateDeposit.Request): Promise<CreateDeposit.Response>;
    getDepositStatus(request: GetDepositStatus.Request): Promise<GetDepositStatus.Response>;
    updatePrice(request: UpdateDepositPrice.Request): Promise<UpdateDepositPrice.Response>;
    cancelDeposit(request: CancelDeposit.Request): Promise<CancelDeposit.Response>;
    sellNow(request: SellDepositNow.Request): Promise<SellDepositNow.Response>;
    markAsSent(request: MarkDepositSent.Request): Promise<MarkDepositSent.Response>;
    getActiveTrades(): Promise<GetActiveTrades.Response>;
    getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse>;
    getInventory(): Promise<GetInventory.Response>;
}
