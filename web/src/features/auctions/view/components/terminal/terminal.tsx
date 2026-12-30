import { ArrowDown } from "lucide-react";
import { useLatestLines } from "@/shared/hooks/useLatestLines";
import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import { Button } from "@/shared/ui/components/button";
import type { LoggedEntry } from "../../../model/activity/activity-entry";
import type { PageStatus } from "../../../model/live/to-page-status";
import { readTerminalStatus } from "./read-terminal-status";
import { TerminalRate } from "./terminal-rate";
import { TerminalRow } from "./terminal-row";

type TerminalProps = {
    lines: ReadonlyArray<LoggedEntry>;
    status: PageStatus;
    watchedCount: number | null;
    isPaused: boolean;
    clock: Ticker;
    isOpen: boolean;
    className?: string;
};

const TITLE = "Terminal";
const IN_TAB_ORDER = 0;

export function Terminal({ lines, status, watchedCount, isPaused, clock, isOpen, className }: TerminalProps) {
    const { listRef, shown, isFollowing, noteScroll, showLatest } = useLatestLines(lines, isOpen);
    const { dot, prompt, doing } = readTerminalStatus(status, { watchedCount, isPaused });
    return (
        <section
            aria-label={TITLE}
            className={cn("relative flex-col overflow-hidden rounded-lg border border-line bg-ground", className)}
        >
            <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
                <i aria-hidden className={cn("size-2 rounded-full", dot)} />
                <h2 className="text-field-label text-ink">{TITLE}</h2>
                <TerminalRate status={status} lines={lines} clock={clock} />
            </header>
            <div className="relative min-h-0 flex-1">
                <div
                    ref={listRef}
                    role="log"
                    aria-live="off"
                    aria-label="Terminal lines"
                    tabIndex={IN_TAB_ORDER}
                    onScroll={noteScroll}
                    className="flex h-full flex-col overflow-y-auto py-2 outline-none focus-visible:focus-ring"
                >
                    <div className="mt-auto">
                        {shown.map((entry) => (
                            <TerminalRow key={entry.id} entry={entry} />
                        ))}
                    </div>
                </div>
                {!isFollowing && (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={showLatest}
                        className="touch-target absolute bottom-2 left-1/2 -translate-x-1/2"
                    >
                        <ArrowDown aria-hidden />
                        Latest line
                    </Button>
                )}
            </div>
            <footer className="flex h-10 shrink-0 items-center gap-2 border-t border-line px-3 text-log text-muted">
                <span aria-hidden className={prompt}>
                    &gt;
                </span>
                {doing}
                <i aria-hidden className="h-3 w-2 terminal-caret bg-faint" />
            </footer>
        </section>
    );
}
