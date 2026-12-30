import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import type { LoggedEntry } from "../../../model/activity/activity-entry";
import { LINES_LIMIT } from "../../../model/activity/lines-limit";
import { formatAgo } from "../../../model/card/format-ago";
import type { PageStatus } from "../../../model/live/to-page-status";
import { countRecentLines } from "../../../model/terminal/count-recent-lines";

type TerminalRateProps = { status: PageStatus; lines: ReadonlyArray<LoggedEntry>; clock: Ticker };

const NOW = "now";

const describe = (status: PageStatus, lines: ReadonlyArray<LoggedEntry>, now: number) => {
    if (status.kind === "connecting") return "starting";
    if (status.kind === "lost" || status.kind === "returning") {
        const ago = formatAgo(now - status.since);
        return ago === NOW ? "stopped just now" : `stopped ${ago} ago`;
    }
    const count = countRecentLines(lines, now);
    if (count === LINES_LIMIT) return `${count}+ lines a minute`;
    return `${count} ${count === 1 ? "line" : "lines"} a minute`;
};

export function TerminalRate({ status, lines, clock }: TerminalRateProps) {
    const words = useTicking(clock, (now) => describe(status, lines, now));
    return <p className="ml-auto text-note text-muted">{words}</p>;
}
