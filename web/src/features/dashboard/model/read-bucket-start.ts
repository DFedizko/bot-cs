const BUCKET_PARTS = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?(?:T(\d{2}):(\d{2}))?$/;
const FIRST = 1;
const MONTH_OFFSET = 1;
const ZERO = 0;

const partOf = (part: string | undefined, fallback: number) => (part === undefined ? fallback : Number(part));

export function readBucketStart(bucket: string): Date {
    const [, year = "", month, day, hour, minute] = BUCKET_PARTS.exec(bucket) ?? [];
    return new Date(
        Date.UTC(
            Number(year),
            partOf(month, FIRST) - MONTH_OFFSET,
            partOf(day, FIRST),
            partOf(hour, ZERO),
            partOf(minute, ZERO),
        ),
    );
}
