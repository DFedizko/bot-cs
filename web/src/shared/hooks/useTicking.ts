import { useSyncExternalStore } from "react";
import type { Ticker } from "@/shared/lib/time/ticker";

type TickValue = string | number | boolean | null;

export function useTicking<TValue extends TickValue>(ticker: Ticker, read: (now: number) => TValue): TValue {
    return useSyncExternalStore(ticker.subscribe, () => read(ticker.now()));
}
