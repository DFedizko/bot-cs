import type {
    SteamTrackingTokenDTO,
    TrackingTokenGateway,
} from "../../application/renew-trade-tracking/tracking-token.gateway";
import type { SteamCredentials } from "../../application/steam-credentials";
import { TradeTrackingToken } from "../../domain/trade-tracking/trade-tracking-token";
import type { SteamSessions } from "../steam/steam-sessions";

export class SteamTrackingTokenAdapter implements TrackingTokenGateway {
    constructor(
        private readonly sessions: SteamSessions,
        private readonly credentials: SteamCredentials,
    ) {}

    async readToken(accountId: number): Promise<SteamTrackingTokenDTO> {
        const { username, password, sharedSecret, identitySecret } = await this.credentials.forAccount(accountId);
        const session = this.sessions.sessionFor({ accountName: username, password, sharedSecret, identitySecret });
        const { steamId, accessToken } = await session.getWebAccessToken();
        return { steamId, token: new TradeTrackingToken(accessToken) };
    }
}
