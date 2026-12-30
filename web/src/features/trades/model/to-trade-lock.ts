import { formatLockEnd } from "./format-lock-end";
import { formatTimeLeft } from "./format-time-left";
import { toLockEnd } from "./to-lock-end";
import type { TradeLock } from "./trade-lock";
import type { TradeRecord } from "./trade-record";

export function toTradeLock(record: TradeRecord, now: number): TradeLock | null {
    const endsAt = toLockEnd(record);
    if (endsAt === null || endsAt <= now) return null;
    return { timeLeft: formatTimeLeft(endsAt - now), endsOn: formatLockEnd(endsAt) };
}
