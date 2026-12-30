import { ProtobufNumbers } from "./protobuf-numbers";

export type CertifiedItem = {
    readonly paintIndex: number;
    readonly patternNumber: number;
    readonly wearRating: number;
};

export class SteamItemCertificate {
    private static readonly HEX_BYTES = /^(?:[0-9a-f]{2})+$/i;
    private static readonly KEY_BYTES = 1;
    private static readonly CHECKSUM_BYTES = 4;
    private static readonly PAINT_INDEX_FIELD = 4;
    private static readonly WEAR_RATING_FIELD = 7;
    private static readonly PATTERN_FIELD = 8;

    static read(text: string): CertifiedItem | undefined {
        if (!SteamItemCertificate.HEX_BYTES.test(text)) return undefined;
        const numbers = ProtobufNumbers.read(SteamItemCertificate.contentOf(Uint8Array.fromHex(text)));
        const paintIndex = numbers?.get(SteamItemCertificate.PAINT_INDEX_FIELD);
        const patternNumber = numbers?.get(SteamItemCertificate.PATTERN_FIELD);
        const wearBits = numbers?.get(SteamItemCertificate.WEAR_RATING_FIELD);
        if (paintIndex === undefined || patternNumber === undefined || wearBits === undefined) return undefined;
        return { paintIndex, patternNumber, wearRating: SteamItemCertificate.floatOf(wearBits) };
    }

    private static contentOf(sealed: Uint8Array): Uint8Array {
        const [key] = sealed;
        return sealed
            .map((byte) => byte ^ key)
            .subarray(SteamItemCertificate.KEY_BYTES, -SteamItemCertificate.CHECKSUM_BYTES);
    }

    private static floatOf(bits: number): number {
        return new Float32Array(new Uint32Array([bits]).buffer)[0];
    }
}
