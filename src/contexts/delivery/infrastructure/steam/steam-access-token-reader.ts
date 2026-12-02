export type SteamWebAccessToken = { steamId: string; accessToken: string };

export interface SteamAccessTokenReader {
    getWebAccessToken(): Promise<SteamWebAccessToken>;
}
