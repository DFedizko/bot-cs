import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import type { QuietScreen } from "../../../model/activity/present-state";
import { formatAgo } from "../../../model/card/format-ago";
import { formatClockTime } from "../../../model/card/format-clock-time";
import { ContourPanel } from "./contour-panel";

type QuietPanelProps = { quiet: QuietScreen; watchedCount: number | null; isPaused: boolean; clock: Ticker };

const TITLE = "Nothing to bid on right now";
const PAUSED_TITLE = "No new bids while paused";
const PAUSED_NOTE = "The bot ignores every new item until you resume bidding.";
const NO_MATCH = "None yet";
const NOW = "now";
const COUNT = new Intl.NumberFormat("en-US");

const describeLastMatch = (at: number | null, now: number) => {
    if (at === null) return NO_MATCH;
    const ago = formatAgo(now - at);
    return ago === NOW ? ago : `${ago} ago`;
};

const describeWatch = (count: number | null) =>
    count === null
        ? "Checking every new listing against your active wanted items."
        : `Checking every new listing against your ${count} active wanted ${count === 1 ? "item" : "items"}.`;

export function QuietPanel({ quiet, watchedCount, isPaused, clock }: QuietPanelProps) {
    const lastMatch = useTicking(clock, (now) => describeLastMatch(quiet.lastMatchAt, now));
    if (isPaused) return <ContourPanel title={PAUSED_TITLE} note={PAUSED_NOTE} />;
    return (
        <ContourPanel title={TITLE} note={describeWatch(watchedCount)}>
            <dl className="flex gap-6">
                <div className="flex flex-col gap-2">
                    <dt className="text-note text-muted">Last match</dt>
                    <dd className="text-figure text-ink">{lastMatch}</dd>
                </div>
                <div className="flex flex-col gap-2">
                    <dt className="text-note text-muted">Checked since {formatClockTime(quiet.checkedSince)}</dt>
                    <dd className="text-figure text-ink">{COUNT.format(quiet.checkedItems)}</dd>
                </div>
            </dl>
        </ContourPanel>
    );
}
