import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import { STEAM_ASSET_PROPERTY, type SteamAssetProperty } from "./steam-asset-property";
import { SteamItemCertificate } from "./steam-item-certificate";

export class SteamItemProperties {
    private static readonly WHOLE_NUMBER = /^\d+$/;
    private static readonly MAX_FLOAT = 1;

    static read(properties: readonly SteamAssetProperty[]): ItemInspection | undefined {
        const valueOf = (id: number) => properties.find(({ propertyid }) => propertyid === id);
        const patternNumber = SteamItemProperties.patternOf(valueOf(STEAM_ASSET_PROPERTY.PATTERN_NUMBER)?.int_value);
        const wearFloat = SteamItemProperties.floatOf(valueOf(STEAM_ASSET_PROPERTY.FULL_FLOAT)?.float_value);
        if (patternNumber === null && wearFloat === null) return undefined;
        const certificate = valueOf(STEAM_ASSET_PROPERTY.CERTIFICATE)?.string_value;
        const paintIndex = SteamItemProperties.paintIndexOf(certificate, patternNumber, wearFloat);
        return { patternNumber, wearFloat, paintIndex };
    }

    private static patternOf(value: string | undefined): number | null {
        const pattern = SteamItemProperties.WHOLE_NUMBER.test(value ?? "") ? Number(value) : null;
        return Number.isSafeInteger(pattern) ? pattern : null;
    }

    private static floatOf(value: string | undefined): number | null {
        const float = value ? Number(value) : Number.NaN;
        return float >= 0 && float <= SteamItemProperties.MAX_FLOAT ? float : null;
    }

    private static paintIndexOf(
        text: string | undefined,
        patternNumber: number | null,
        wearFloat: number | null,
    ): number | null {
        const certified = SteamItemCertificate.read(text ?? "");
        if (!certified || wearFloat === null) return null;
        const isSameItem = certified.patternNumber === patternNumber && certified.wearRating === Math.fround(wearFloat);
        return isSameItem ? certified.paintIndex : null;
    }
}
