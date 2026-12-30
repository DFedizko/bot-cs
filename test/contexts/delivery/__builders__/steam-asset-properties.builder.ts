import type { SteamAssetProperty } from "@/contexts/delivery/infrastructure/steam/steam-asset-property";
import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import { steamCertificate } from "./steam-certificate.builder";

export const patternProperty = (patternNumber: number): SteamAssetProperty => ({
    propertyid: 1,
    int_value: String(patternNumber),
    name: "Pattern Template",
});

export const wearProperty = (wearRating: number): SteamAssetProperty => ({
    propertyid: 2,
    float_value: String(wearRating),
    name: "Wear Rating",
});

export const certificateProperty = (certificate: string): SteamAssetProperty => ({
    propertyid: 6,
    string_value: certificate,
    name: "Item Certificate",
});

export const inspectedItem = (overrides: Partial<ItemInspection> = {}): ItemInspection => ({
    patternNumber: 412,
    fullFloat: 0.015625953674316406,
    paintIndex: 419,
    ...overrides,
});

export const steamProperties = (overrides: Partial<{ [Fact in keyof ItemInspection]: number }> = {}) => {
    const { patternNumber, fullFloat, paintIndex } = { ...inspectedItem(), ...overrides } as Record<string, number>;
    const certificate = steamCertificate({ patternNumber, wearRating: fullFloat, paintIndex });
    return [patternProperty(patternNumber), wearProperty(fullFloat), certificateProperty(certificate)];
};
