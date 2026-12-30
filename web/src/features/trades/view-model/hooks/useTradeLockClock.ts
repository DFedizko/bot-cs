import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { isLockCheckDue } from "../../model/is-lock-check-due";
import { toLockEnd } from "../../model/to-lock-end";
import type { TradeRecord } from "../../model/trade-record";
import { useClock } from "../ports/clock";

const TICK_MS = 5_000;
const NOTHING_TO_STOP = () => undefined;

export function useTradeLockClock(records: ReadonlyArray<TradeRecord>, refetch: () => void): number {
    const clock = useClock();
    const isCounting = records.some((record) => toLockEnd(record) !== null);
    const subscribe = useCallback(
        (onTick: () => void) => (isCounting ? clock.every(TICK_MS, onTick) : NOTHING_TO_STOP),
        [clock, isCounting],
    );
    const now = useSyncExternalStore(subscribe, () => Math.floor(clock.now() / TICK_MS) * TICK_MS);
    const checkedUntil = useRef(now);
    useEffect(() => {
        const isDue = isLockCheckDue(records, checkedUntil.current, now);
        checkedUntil.current = now;
        if (isDue) refetch();
    }, [records, now, refetch]);
    return now;
}
