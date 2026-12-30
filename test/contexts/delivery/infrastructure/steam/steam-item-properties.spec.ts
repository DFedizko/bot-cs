import { SteamItemProperties } from "@/contexts/delivery/infrastructure/steam/steam-item-properties";
import {
    certificateProperty,
    inspectedItem,
    patternProperty,
    steamProperties,
    wearProperty,
} from "@/contexts/delivery/__builders__/steam-asset-properties.builder";
import { steamCertificate } from "@/contexts/delivery/__builders__/steam-certificate.builder";

const PATTERN = 412;
const FLOAT = 0.015625953674316406;
const OTHER_FLOAT = 0.25;
const BROKEN = "zz";
const CERTIFICATE = steamCertificate({ patternNumber: PATTERN, wearRating: FLOAT });
const NO_PAINT = inspectedItem({ paintIndex: null });

describe("SteamItemProperties", () => {
    it("Should read the pattern, the exact float and the paint index", () => {
        const inspection = SteamItemProperties.read(steamProperties());

        expect(inspection).toEqual(inspectedItem());
    });

    it("Should keep a pattern numbered 0", () => {
        const inspection = SteamItemProperties.read([patternProperty(0)]);

        expect(inspection).toEqual({ patternNumber: 0, wearFloat: null, paintIndex: null });
    });

    it.each([
        { only: "the pattern", properties: [patternProperty(PATTERN)], known: { patternNumber: PATTERN } },
        { only: "the float", properties: [wearProperty(FLOAT)], known: { wearFloat: FLOAT } },
    ])("Should leave the rest unknown when Steam sends only $only", ({ properties, known }) => {
        const inspection = SteamItemProperties.read(properties);

        expect(inspection).toEqual({ patternNumber: null, wearFloat: null, paintIndex: null, ...known });
    });

    it.each([
        { problem: "is broken", certificate: BROKEN },
        { problem: "has another pattern", certificate: steamCertificate({ wearRating: FLOAT, patternNumber: 7 }) },
        {
            problem: "has another float",
            certificate: steamCertificate({ patternNumber: PATTERN, wearRating: OTHER_FLOAT }),
        },
    ])("Should give no paint index when the certificate $problem", ({ certificate }) => {
        const properties = [patternProperty(PATTERN), wearProperty(FLOAT), certificateProperty(certificate)];

        const inspection = SteamItemProperties.read(properties);

        expect(inspection).toEqual(NO_PAINT);
    });

    it.each([
        { missing: "the float", properties: [patternProperty(PATTERN), certificateProperty(CERTIFICATE)] },
        { missing: "the pattern", properties: [wearProperty(FLOAT), certificateProperty(CERTIFICATE)] },
    ])("Should give no paint index when $missing can't confirm the certificate", ({ properties }) => {
        const inspection = SteamItemProperties.read(properties);

        expect(inspection?.paintIndex).toBeNull();
    });

    it.each([
        { sent: "no properties", properties: [] },
        { sent: "only a certificate", properties: [certificateProperty(CERTIFICATE)] },
        { sent: "only other properties", properties: [{ propertyid: 3, int_value: "5" }] },
        {
            sent: "values that aren't numbers",
            properties: [
                { propertyid: 1, int_value: "many" },
                { propertyid: 2, float_value: "" },
            ],
        },
        {
            sent: "numbers followed by text or too long to be exact",
            properties: [
                { propertyid: 1, int_value: "12345678901234567890123" },
                { propertyid: 2, float_value: "0.5abc" },
            ],
        },
        {
            sent: "impossible values",
            properties: [
                { propertyid: 1, int_value: "-3" },
                { propertyid: 2, float_value: "1.5" },
            ],
        },
    ])("Should know nothing when Steam sends $sent", ({ properties }) => {
        const inspection = SteamItemProperties.read(properties);

        expect(inspection).toBeUndefined();
    });
});
