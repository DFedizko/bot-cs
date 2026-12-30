import type { StateTone } from "../../../model/card/card-state";

type ToneClasses = { text: string; pill: string; border: string; fill: string };

export const STATE_TONES: Readonly<Record<StateTone, ToneClasses>> = {
    us: { text: "text-accent", pill: "border-accent/40 bg-accent/15", border: "border-accent/40", fill: "bg-accent" },
    against: {
        text: "text-warning",
        pill: "border-warning/40 bg-warning/15",
        border: "border-warning/50",
        fill: "bg-warning",
    },
    stopped: {
        text: "text-danger",
        pill: "border-danger/40 bg-danger/15",
        border: "border-danger/50",
        fill: "bg-danger",
    },
    quiet: { text: "text-muted", pill: "border-line-strong bg-surface-3", border: "border-line", fill: "bg-faint" },
    profit: {
        text: "text-positive",
        pill: "border-positive/40 bg-positive/15",
        border: "border-line",
        fill: "bg-positive",
    },
};
