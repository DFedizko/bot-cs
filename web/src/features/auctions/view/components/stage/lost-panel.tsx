import type { PageStatus } from "../../../model/live/to-page-status";
import { BrokenLink } from "./broken-link";
import { LOST_WORDS } from "./lost-words";

type LostPanelProps = { status: Extract<PageStatus, { kind: "lost" }> };

const TRYING = "Trying again";

export function LostPanel({ status: { lost, attempt } }: LostPanelProps) {
    const { title, note } = LOST_WORDS[lost];
    return (
        <article
            aria-label={title}
            className="flex min-h-72 flex-1 shrink-0 flex-col items-center justify-center gap-6 rounded-lg border border-warning/50 bg-surface p-6 text-center"
        >
            <BrokenLink lost={lost} />
            <div className="flex max-w-md flex-col gap-2">
                <h2 className="text-page-title text-ink">{title}</h2>
                <p className="text-body text-muted">{note}</p>
                <p className="text-body text-ink">{attempt === null ? TRYING : `${TRYING}, attempt ${attempt}`}</p>
            </div>
        </article>
    );
}
