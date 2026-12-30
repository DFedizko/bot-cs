import type { CSSProperties } from "react";
import { useTicking } from "@/shared/hooks/useTicking";
import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import { isEndingSoon } from "../../../model/card/is-ending-soon";
import type { CardTime } from "../../../model/card/to-card-time";

type TimeLineProps = { time: CardTime; clock: Ticker; isStale?: boolean; isLarge?: boolean };

const FULL = 100;

const percentLeft = (time: CardTime, now: number) => {
    if (time.kind !== "countdown") return 0;
    const share = ((time.to - now) / Math.max(1, time.to - time.from)) * FULL;
    return Math.round(Math.max(0, Math.min(FULL, share)));
};

export function TimeLine({ time, clock, isStale = false, isLarge = false }: TimeLineProps) {
    const fill = useTicking(clock, (now) => percentLeft(time, now));
    const isSoon = useTicking(clock, (now) => isEndingSoon(time, now)) && !isStale;
    if (time.kind !== "countdown") return null;
    return (
        <span aria-hidden className={cn("absolute inset-x-0 bottom-0 bg-line", isLarge ? "h-1" : "h-px")}>
            <i
                style={{ "--fill": fill } as CSSProperties}
                className={cn("block h-full line-fill", isLarge ? "bg-ink" : "bg-faint", isSoon && "bg-warning")}
            />
        </span>
    );
}
