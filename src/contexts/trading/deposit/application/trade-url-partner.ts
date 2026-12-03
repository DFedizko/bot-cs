const STEAM_ID_64_BASE = 76561197960265728n;
const PARTNER_PARAM = "partner";
const STEAM_COMMUNITY_HOST = "steamcommunity.com";
const PLAIN_DIGITS = /^\d+$/;

export class TradeUrlPartner {
    static steamIdOf(tradeUrl: string): string | undefined {
        const url = URL.parse(tradeUrl);
        if (url?.hostname !== STEAM_COMMUNITY_HOST) return undefined;
        const partner = url.searchParams.get(PARTNER_PARAM);
        if (!partner || !PLAIN_DIGITS.test(partner)) return undefined;
        return String(STEAM_ID_64_BASE + BigInt(partner));
    }
}
