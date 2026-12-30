export const STEAM_ASSET_PROPERTY = {
    PATTERN_NUMBER: 1,
    FULL_FLOAT: 2,
    CERTIFICATE: 6,
} as const;

export interface SteamAssetProperty {
    readonly propertyid: number;
    readonly name?: string;
    readonly int_value?: string;
    readonly float_value?: string;
    readonly string_value?: string;
}
