import type {
    TradeTrackingGateway,
    TradeTrackingStatusDTO,
} from "../../application/renew-trade-tracking/trade-tracking.gateway";
import type { TradeTrackingToken } from "../../domain/trade-tracking/trade-tracking-token";
import type { CsgTradeTrackingHttp } from "../http/csgoempire/csg-trade-tracking.http";
import type { GetAutomationStatusData } from "../http/csgoempire/get-automation-status";

export class CsgTradeTrackingGatewayAdapter implements TradeTrackingGateway {
    constructor(private readonly http: CsgTradeTrackingHttp) {}

    async getStatus(): Promise<TradeTrackingStatusDTO> {
        const { data } = await this.http.getAutomationStatus();
        return { steamId: data.steam_id, hasToken: data.has_access_token, expiresAtMs: this.expiryOf(data) };
    }

    async updateToken(token: TradeTrackingToken): Promise<void> {
        await this.http.updateAccessToken({ access_token: token.getValue() });
    }

    private expiryOf(data: GetAutomationStatusData): number | undefined {
        if (data.access_token_expires_at === null) return undefined;
        const expiresAtMs = Date.parse(data.access_token_expires_at);
        return Number.isNaN(expiresAtMs) ? undefined : expiresAtMs;
    }
}
