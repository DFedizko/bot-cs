import { Pause } from "lucide-react";
import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import { describeFinishing } from "../../../model/pause/describe-finishing";
import { describePauseStart } from "../../../model/pause/describe-pause-start";

type PausedNoticeProps = { since: number | null; finishingCount: number | null; isLastKnown: boolean; clock: Ticker };

const LABEL = "Bidding paused";
const LAST_KNOWN_LABEL = "Last known pause";
const STILL_RUNNING = "Deliveries and sales continue.";
const LAST_KNOWN = "Bidding was paused when this page last heard from the bot";
const NEVER_STOPPED = "Pausing never stops deliveries or sales.";

export function PausedNotice({ since, finishingCount, isLastKnown, clock }: PausedNoticeProps) {
    const title = useTicking(clock, (now) => describePauseStart(since, now));
    return (
        <section
            aria-label={isLastKnown ? LAST_KNOWN_LABEL : LABEL}
            className="flex gap-3 rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-warning"
        >
            <Pause aria-hidden className="size-4 shrink-0" />
            <div className="flex flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-field-label text-ink">{isLastKnown ? LAST_KNOWN : title}</h2>
                <p className="text-helper text-ink">
                    {finishingCount !== null && `${describeFinishing(finishingCount)} `}
                    {isLastKnown ? NEVER_STOPPED : STILL_RUNNING}
                </p>
            </div>
        </section>
    );
}
