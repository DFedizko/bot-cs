type Numbers = ReadonlyMap<number, number>;
type Varint = { readonly value: number; readonly next: number };

export class ProtobufNumbers {
    private static readonly WIRE_TYPES = 8;
    private static readonly VARINT = 0;
    private static readonly FIXED_64 = 1;
    private static readonly DELIMITED = 2;
    private static readonly FIXED_32 = 5;
    private static readonly FIXED_64_BYTES = 8;
    private static readonly FIXED_32_BYTES = 4;
    private static readonly VARINT_BASE = 128;
    private static readonly MAX_VARINT_BYTES = 10;

    static read(bytes: Uint8Array): Numbers | undefined {
        return ProtobufNumbers.readFrom(bytes, 0, new Map());
    }

    private static readFrom(bytes: Uint8Array, start: number, known: Numbers): Numbers | undefined {
        if (start === bytes.length) return known;
        const tag = ProtobufNumbers.varintAt(bytes, start);
        const value = tag && ProtobufNumbers.varintAt(bytes, tag.next);
        if (!tag) return undefined;
        const field = Math.floor(tag.value / ProtobufNumbers.WIRE_TYPES);
        const wireType = tag.value % ProtobufNumbers.WIRE_TYPES;
        if (wireType === ProtobufNumbers.VARINT) {
            return value && ProtobufNumbers.readFrom(bytes, value.next, new Map([...known, [field, value.value]]));
        }
        const end = ProtobufNumbers.endOf(wireType, tag.next, value);
        if (end === undefined || end > bytes.length) return undefined;
        return ProtobufNumbers.readFrom(bytes, end, known);
    }

    private static varintAt(bytes: Uint8Array, start: number): Varint | undefined {
        const candidates = bytes.subarray(start, start + ProtobufNumbers.MAX_VARINT_BYTES);
        const last = candidates.findIndex((byte) => byte < ProtobufNumbers.VARINT_BASE);
        if (last < 0) return undefined;
        const value = candidates
            .subarray(0, last + 1)
            .reduceRight(
                (total, byte) => total * ProtobufNumbers.VARINT_BASE + (byte % ProtobufNumbers.VARINT_BASE),
                0,
            );
        return { value, next: start + last + 1 };
    }

    private static endOf(wireType: number, start: number, length: Varint | undefined): number | undefined {
        if (wireType === ProtobufNumbers.FIXED_64) return start + ProtobufNumbers.FIXED_64_BYTES;
        if (wireType === ProtobufNumbers.FIXED_32) return start + ProtobufNumbers.FIXED_32_BYTES;
        if (wireType === ProtobufNumbers.DELIMITED && length) return length.next + length.value;
        return undefined;
    }
}
