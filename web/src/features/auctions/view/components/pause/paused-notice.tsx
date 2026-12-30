import { Pause } from "lucide-react";
import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import { describeFinishing } from "../../../model/pause/describe-finishing";
import { describePauseStart } from "../../../model/pause/describe-pause-start";

type PausedNoticeProps = { since: number | null; finishingCount: number | null; clock: Ticker };

const LABEL = "Bidding paused";
const STILL_RUNNING = "Deliveries and sales continue.";

export function PausedNotice({ since, finishingCount, clock }: PausedNoticeProps) {
    const title = useTicking(clock, (now) => describePauseStart(since, now));
    return (
        <section
            aria-label={LABEL}
            className="flex gap-3 rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-warning"
        >
            <Pause aria-hidden className="size-4 shrink-0" />
            <div className="flex flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-field-label text-ink">{title}</h2>
                <p className="text-helper text-ink">
                    {finishingCount !== null && `${describeFinishing(finishingCount)} `}
                    {STILL_RUNNING}
                </p>
            </div>
        </section>
    );
}
