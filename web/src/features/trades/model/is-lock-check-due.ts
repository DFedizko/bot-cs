import { toLockEnd } from "./to-lock-end";
import type { TradeRecord } from "./trade-record";

const CHECK_DELAYS_MS = [5_000, 30_000, 120_000];

const isWithin = (time: number, after: number, until: number) => time > after && time <= until;

export const isLockCheckDue = (records: ReadonlyArray<TradeRecord>, after: number, until: number): boolean =>
    records
        .map(toLockEnd)
        .some((endsAt) => endsAt !== null && CHECK_DELAYS_MS.some((delay) => isWithin(endsAt + delay, after, until)));
