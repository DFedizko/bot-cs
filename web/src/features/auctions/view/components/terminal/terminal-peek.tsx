import type { LoggedEntry } from "../../../model/activity/activity-entry";
import { TerminalRow } from "./terminal-row";

type TerminalPeekProps = { latest: LoggedEntry | undefined; hasFocus: boolean; onOpen: () => void };

const NO_LINES = "No lines yet";

export function TerminalPeek({ latest, hasFocus, onOpen }: TerminalPeekProps) {
    return (
        <button
            type="button"
            aria-label="Open terminal"
            autoFocus={hasFocus}
            onClick={onOpen}
            className="flex shrink-0 cursor-pointer flex-col gap-2 rounded-t-xl border-t border-line bg-surface-2 pt-2 pb-3 text-left outline-none focus-visible:focus-ring xl:hidden"
        >
            <i aria-hidden className="mx-auto h-1 w-8 rounded-full bg-line-strong" />
            {latest ? <TerminalRow entry={latest} /> : <span className="px-3 text-log text-muted">{NO_LINES}</span>}
        </button>
    );
}
