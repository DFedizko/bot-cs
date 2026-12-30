import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import type { ActivityState } from "../../../model/activity/activity-state";
import { describeToday } from "../../../model/live/describe-today";
import { FinishedItem } from "./finished-item";
import { SectionHeading } from "./section-heading";

type FinishedRowProps = { activity: ActivityState; clock: Ticker };

const TITLE = "Just finished";
const NOTHING = "Nothing has finished yet.";
const SHOWN = 4;

export function FinishedRow({ activity, clock }: FinishedRowProps) {
    const today = useTicking(clock, (now) => describeToday(activity, now));
    return (
        <section aria-label={TITLE} className="flex shrink-0 flex-col gap-3">
            <SectionHeading title={TITLE} note={today} />
            {activity.finished.length === 0 && <p className="text-helper text-muted">{NOTHING}</p>}
            <ul aria-label={TITLE} className="grid gap-2 empty:hidden @md:grid-cols-2 @3xl:grid-cols-4">
                {activity.finished.slice(0, SHOWN).map((skin) => (
                    <FinishedItem key={`${skin.itemId}${skin.result}`} skin={skin} clock={clock} />
                ))}
            </ul>
        </section>
    );
}
