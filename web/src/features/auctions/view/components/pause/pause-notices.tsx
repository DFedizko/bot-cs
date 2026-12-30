import type { Ticker } from "@/shared/lib/time/ticker";
import type { PauseControl } from "../../../model/pause/pause-control";
import { PausedNotice } from "./paused-notice";

type PauseNoticesProps = {
    control: PauseControl;
    reason: string | null;
    reasonId: string;
    finishingCount: number | null;
    clock: Ticker;
};

const REFUSED_WORDS = {
    pause: "Bidding wasn't paused: the bot didn't confirm it. Try again.",
    resume: "Bidding wasn't resumed: the bot didn't confirm it. Try again.",
};

export function PauseNotices({ control, reason, reasonId, finishingCount, clock }: PauseNoticesProps) {
    const { pause, refused } = control;
    if (!pause?.paused && !refused && !reason) return null;
    return (
        <div className="flex shrink-0 flex-col gap-2 px-3 pt-3 md:px-4 md:pt-4 xl:px-6">
            {refused && (
                <p
                    role="alert"
                    className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-helper text-danger"
                >
                    {REFUSED_WORDS[refused]}
                </p>
            )}
            {pause?.paused && (
                <PausedNotice
                    since={pause.since}
                    finishingCount={finishingCount}
                    isLastKnown={control.isBotLost}
                    clock={clock}
                />
            )}
            {reason && (
                <p id={reasonId} className="text-helper text-warning">
                    {reason}
                </p>
            )}
        </div>
    );
}
