import type { TradeTrackingToken } from "../../domain/trade-tracking/trade-tracking-token";

export type TradeTrackingStatusDTO = { steamId: string; hasToken: boolean; expiresAtMs?: number };

export interface TradeTrackingGateway {
    getStatus(): Promise<TradeTrackingStatusDTO>;
    updateToken(token: TradeTrackingToken): Promise<void>;
}
