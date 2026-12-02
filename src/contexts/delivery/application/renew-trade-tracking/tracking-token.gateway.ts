import type { TradeTrackingToken } from "../../domain/trade-tracking/trade-tracking-token";

export type SteamTrackingTokenDTO = { steamId: string; token: TradeTrackingToken };

export interface TrackingTokenGateway {
    readToken(accountId: number): Promise<SteamTrackingTokenDTO>;
}
