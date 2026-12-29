import { memo } from "react";
import { cn } from "@/shared/lib/cn";
import type { LoggedEntry } from "../../../model/activity/activity-entry";
import { formatClockTime } from "../../../model/card/format-clock-time";
import { toTerminalLine } from "../../../model/terminal/to-terminal-line";
import { LINE_TONES } from "./line-tones";

type TerminalRowProps = { entry: LoggedEntry };

export const TerminalRow = memo(function TerminalRowContent({ entry }: TerminalRowProps) {
    const { tag, tone, text, value } = toTerminalLine(entry);
    const classes = LINE_TONES[tone];
    return (
        <p className={cn("flex h-6 items-center gap-2 px-3 text-log whitespace-nowrap", classes.row)}>
            <time className="w-14 shrink-0 text-muted">{formatClockTime(entry.at, { seconds: true })}</time>
            <b className={cn("w-11 shrink-0", classes.tag)}>{tag}</b>
            <span className="min-w-0 flex-1 truncate">{text}</span>
            <span className={cn("shrink-0", classes.value)}>{value}</span>
        </p>
    );
});
