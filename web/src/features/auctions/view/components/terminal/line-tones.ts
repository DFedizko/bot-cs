import type { LineTone } from "../../../model/terminal/terminal-line";

type LineClasses = { row: string; tag: string; value: string };

export const LINE_TONES: Readonly<Record<LineTone, LineClasses>> = {
    quiet: { row: "text-muted", tag: "text-muted", value: "text-muted" },
    plain: { row: "text-ink", tag: "text-ink", value: "text-ink" },
    us: { row: "text-ink", tag: "text-accent", value: "text-ink" },
    win: { row: "bg-accent/15 text-ink", tag: "text-accent", value: "text-ink" },
    against: { row: "text-ink", tag: "text-warning", value: "text-ink" },
    bad: { row: "text-ink", tag: "text-danger", value: "text-ink" },
    good: { row: "text-ink", tag: "text-positive", value: "text-positive" },
};
