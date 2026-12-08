import type { CheckAutomationTrades } from "./check-automation-trades";
import type { GetAutomationStatus } from "./get-automation-status";
import type { UpdateAccessToken } from "./update-access-token";

export interface CsgTradeTrackingHttp {
    updateAccessToken(request: UpdateAccessToken.Request): Promise<UpdateAccessToken.Response>;
    getAutomationStatus(): Promise<GetAutomationStatus.Response>;
    checkAutomationTrades(): Promise<CheckAutomationTrades.Response>;
}
