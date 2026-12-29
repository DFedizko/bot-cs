import { useTicking } from "@/shared/hooks/useTicking";
import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import { formatClockTime } from "../../../model/card/format-clock-time";
import { formatDuration } from "../../../model/card/format-duration";
import type { CardTime } from "../../../model/card/to-card-time";

type CardTimeProps = { time: CardTime; clock: Ticker; isStale: boolean; isLarge?: boolean };

const SOON_MS = 10_000;
const NO_FIGURE = "–";
const ENDING = "ending";
const ESTIMATED = "estimated";

const readFigure = (time: CardTime, now: number) => {
    if (time.kind === "countdown") return formatDuration(time.to - now);
    if (time.kind === "elapsed") return formatDuration(now - time.since);
    return time.kind === "moment" ? formatClockTime(time.at) : NO_FIGURE;
};

const isEnding = (time: CardTime, now: number) =>
    time.kind === "countdown" && time.isAuction && time.to - now <= SOON_MS;

const describe = (time: CardTime, isLarge: boolean) =>
    isLarge && time.kind === "countdown" && time.isAuction
        ? `${time.label} of ${formatDuration(time.to - time.from)}`
        : time.label;

export function CardTimeFigure({ time, clock, isStale, isLarge = false }: CardTimeProps) {
    const figure = useTicking(clock, (now) => readFigure(time, now));
    const isSoon = useTicking(clock, (now) => isEnding(time, now)) && !isStale;
    const isMuted = isStale || time.kind === "moment" || time.kind === "unknown";
    const note = isSoon ? ENDING : describe(time, isLarge);
    return (
        <p
            role="timer"
            className={cn("flex shrink-0 flex-col items-end gap-2", isSoon ? "text-warning" : "text-muted")}
        >
            <b
                className={cn(
                    isLarge ? "text-amount-xl @3xl:text-amount-hero" : "text-amount",
                    !isMuted && !isSoon && "text-ink",
                )}
            >
                {figure}
            </b>
            <span className={isLarge ? "text-helper" : "text-note"}>{isStale ? ESTIMATED : note}</span>
        </p>
    );
}
