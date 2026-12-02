import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { CsgTradeTrackingHttp } from "../../../infrastructure/http/csgoempire/csg-trade-tracking.http";
import type { CheckAutomationTrades } from "../../../infrastructure/http/csgoempire/check-automation-trades";
import type { GetAutomationStatus } from "../../../infrastructure/http/csgoempire/get-automation-status";
import type { UpdateAccessToken } from "../../../infrastructure/http/csgoempire/update-access-token";

const ACCESS_TOKEN_PATH = "/trading/automation/access-token";
const STATUS_PATH = "/trading/automation/status";
const CHECK_TRADES_PATH = "/trading/automation/check-trades";

export class CsgTradeTrackingHttpAdapter implements CsgTradeTrackingHttp {
    constructor(private readonly httpClient: HttpClient) {}

    updateAccessToken(request: UpdateAccessToken.Request): Promise<UpdateAccessToken.Response> {
        return this.httpClient.put<UpdateAccessToken.Response, UpdateAccessToken.Request>(ACCESS_TOKEN_PATH, {
            body: request,
        });
    }

    getAutomationStatus(): Promise<GetAutomationStatus.Response> {
        return this.httpClient.get<GetAutomationStatus.Response>(STATUS_PATH);
    }

    checkAutomationTrades(): Promise<CheckAutomationTrades.Response> {
        return this.httpClient.post<CheckAutomationTrades.Response>(CHECK_TRADES_PATH);
    }
}
