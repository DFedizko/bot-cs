export type CertificateFields = { weapon: number; paintIndex: number; wearRating: number; patternNumber: number };

const XOR_KEY = 0xa7;
const CHECKSUM = [1, 2, 3, 4];
const LOW_BITS = 0x7f;
const MORE_BYTES = 0x80;
const VARINT_BASE = 0x80;
const WIRE_TYPES = 8;
const DELIMITED = 2;
const FIXED_32 = 5;
const HEX_DIGITS = 2;
const HEX = 16;
const FIELD = { WEAPON: 3, PAINT_INDEX: 4, WEAR_RATING: 7, PATTERN: 8, STICKERS: 12, UNUSED: 15 };
const STICKER = [8, 1, 16, 2];
const FIXED_VALUE = [0, 0, 128, 63];

export const certificateFields = (overrides: Partial<CertificateFields> = {}): CertificateFields => ({
    weapon: 507,
    paintIndex: 419,
    wearRating: 0.03125,
    patternNumber: 412,
    ...overrides,
});

const varint = (value: number): number[] =>
    value < VARINT_BASE ? [value] : [(value & LOW_BITS) | MORE_BYTES, ...varint(Math.floor(value / VARINT_BASE))];
const numberField = (field: number, value: number): number[] => [...varint(field * WIRE_TYPES), ...varint(value)];
const bitsOf = (value: number): number => new Uint32Array(new Float32Array([value]).buffer)[0];
const toHex = (bytes: number[]): string =>
    bytes.map((byte) => (byte ^ XOR_KEY).toString(HEX).padStart(HEX_DIGITS, "0")).join("");

export const sealedCertificate = (content: number[]): string => toHex([0, ...content, ...CHECKSUM]).toUpperCase();

export const certificateContent = (overrides: Partial<CertificateFields> = {}): number[] => {
    const { weapon, paintIndex, wearRating, patternNumber } = certificateFields(overrides);
    return [
        ...numberField(FIELD.WEAPON, weapon),
        ...numberField(FIELD.PAINT_INDEX, paintIndex),
        ...numberField(FIELD.WEAR_RATING, bitsOf(wearRating)),
        ...numberField(FIELD.PATTERN, patternNumber),
        ...varint(FIELD.STICKERS * WIRE_TYPES + DELIMITED),
        STICKER.length,
        ...STICKER,
        ...varint(FIELD.UNUSED * WIRE_TYPES + FIXED_32),
        ...FIXED_VALUE,
    ];
};

export const steamCertificate = (overrides: Partial<CertificateFields> = {}): string =>
    sealedCertificate(certificateContent(overrides));
