import { SteamItemCertificate } from "@/contexts/delivery/infrastructure/steam/steam-item-certificate";
import {
    certificateContent,
    certificateFields,
    sealedCertificate,
    steamCertificate,
} from "@/contexts/delivery/__builders__/steam-certificate.builder";

const ENDLESS_NUMBER = [32, 255, 255, 255];
const TEXT_LONGER_THAN_THE_REST = [98, 120, 1];
const UNKNOWN_WIRE_TYPE = [35, 1];
const FIXED_64_CUT_SHORT = [33, 1, 2];
const ODD_DIGITS = "abc";

describe("SteamItemCertificate", () => {
    it("Should read the paint index, the pattern and the float", () => {
        const { paintIndex, patternNumber, wearRating } = certificateFields();

        const certificate = SteamItemCertificate.read(steamCertificate());

        expect(certificate).toEqual({ paintIndex, patternNumber, wearRating });
    });

    it("Should read it in lower case too", () => {
        const certificate = SteamItemCertificate.read(steamCertificate().toLowerCase());

        expect(certificate?.paintIndex).toBe(certificateFields().paintIndex);
    });

    it.each([
        { problem: "is empty", text: "" },
        { problem: "isn't hexadecimal", text: "not a certificate" },
        { problem: "has an odd number of digits", text: ODD_DIGITS },
        { problem: "is too short", text: "a7a6a5a4" },
        { problem: "has a number that never ends", text: sealedCertificate(ENDLESS_NUMBER) },
        { problem: "has a text longer than itself", text: sealedCertificate(TEXT_LONGER_THAN_THE_REST) },
        { problem: "has an unknown kind of field", text: sealedCertificate(UNKNOWN_WIRE_TYPE) },
        { problem: "ends in the middle of a field", text: sealedCertificate(FIXED_64_CUT_SHORT) },
        { problem: "is cut in the middle", text: sealedCertificate(certificateContent().slice(0, -2)) },
        { problem: "holds none of the facts", text: sealedCertificate([]) },
    ])("Should read nothing when it $problem", ({ text }) => {
        const certificate = SteamItemCertificate.read(text);

        expect(certificate).toBeUndefined();
    });
});
