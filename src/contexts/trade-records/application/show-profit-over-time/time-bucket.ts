export enum BucketSize {
    HOUR = "hour",
    DAY = "day",
    MONTH = "month",
    YEAR = "year",
}

export type LocalTime = {
    year: number;
    month: number;
    day: number;
    hour: number;
};

type BucketIndexing = {
    indexOf(time: LocalTime): number;
    labelOf(index: number): string;
};

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export class TimeBucket {
    static readonly HOURS_UP_TO_MS = 2 * DAY_MS;
    static readonly DAYS_UP_TO_MS = 92 * DAY_MS;
    static readonly MONTHS_UP_TO_MS = 731 * DAY_MS;
    private static readonly SIZES_BY_LENGTH: readonly [number, BucketSize][] = [
        [TimeBucket.HOURS_UP_TO_MS, BucketSize.HOUR],
        [TimeBucket.DAYS_UP_TO_MS, BucketSize.DAY],
        [TimeBucket.MONTHS_UP_TO_MS, BucketSize.MONTH],
    ];
    private static readonly MONTHS_IN_YEAR = 12;
    private static readonly ZERO_BASED = 1;
    private static readonly LABEL_START = 0;
    private static readonly HOUR_LABEL_END = 13;
    private static readonly DAY_LABEL_END = 10;
    private static readonly FULL_HOUR = ":00";
    private static readonly MONTH_DIGITS = 2;
    private static readonly PAD = "0";
    private static readonly INDEXINGS: Record<BucketSize, BucketIndexing> = {
        [BucketSize.HOUR]: {
            indexOf: ({ year, month, day, hour }) => TimeBucket.utcOf(year, month, day, hour) / HOUR_MS,
            labelOf: (index) =>
                `${TimeBucket.isoUpTo(index * HOUR_MS, TimeBucket.HOUR_LABEL_END)}${TimeBucket.FULL_HOUR}`,
        },
        [BucketSize.DAY]: {
            indexOf: ({ year, month, day }) => TimeBucket.utcOf(year, month, day) / DAY_MS,
            labelOf: (index) => TimeBucket.isoUpTo(index * DAY_MS, TimeBucket.DAY_LABEL_END),
        },
        [BucketSize.MONTH]: {
            indexOf: ({ year, month }) => year * TimeBucket.MONTHS_IN_YEAR + month - TimeBucket.ZERO_BASED,
            labelOf: (index) => TimeBucket.monthLabelOf(index),
        },
        [BucketSize.YEAR]: {
            indexOf: ({ year }) => year,
            labelOf: String,
        },
    };

    constructor(private readonly size: BucketSize) {}

    static forPeriod(from: number, to: number): TimeBucket {
        const fitting = TimeBucket.SIZES_BY_LENGTH.find(([upToMs]) => to - from <= upToMs);
        return new TimeBucket(fitting?.[1] ?? BucketSize.YEAR);
    }

    getSize(): BucketSize {
        return this.size;
    }

    labelOf(time: LocalTime): string {
        const indexing = TimeBucket.INDEXINGS[this.size];
        return indexing.labelOf(indexing.indexOf(time));
    }

    labelsBetween(first: LocalTime, last: LocalTime): string[] {
        const indexing = TimeBucket.INDEXINGS[this.size];
        const firstIndex = indexing.indexOf(first);
        const count = indexing.indexOf(last) - firstIndex + 1;
        return Array.from({ length: count }, (_, offset) => indexing.labelOf(firstIndex + offset));
    }

    private static utcOf(year: number, month: number, day: number, hour = 0): number {
        return Date.UTC(year, month - TimeBucket.ZERO_BASED, day, hour);
    }

    private static isoUpTo(milliseconds: number, end: number): string {
        return new Date(milliseconds).toISOString().slice(TimeBucket.LABEL_START, end);
    }

    private static monthLabelOf(index: number): string {
        const year = Math.floor(index / TimeBucket.MONTHS_IN_YEAR);
        const month = (index % TimeBucket.MONTHS_IN_YEAR) + TimeBucket.ZERO_BASED;
        return `${year}-${String(month).padStart(TimeBucket.MONTH_DIGITS, TimeBucket.PAD)}`;
    }
}
