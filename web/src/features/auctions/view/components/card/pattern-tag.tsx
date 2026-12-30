import { cn } from "@/shared/lib/cn";
import type { Pattern } from "../../../model/card/to-pattern";

type PatternTagProps = { pattern: Pattern };

const SWATCHES: Readonly<Record<Pattern["kind"], string>> = { fade: "pattern-fade", blue: "pattern-blue" };

export function PatternTag({ pattern: { kind, label, value } }: PatternTagProps) {
    return (
        <span className="inline-flex h-6 items-center gap-1 rounded-full border border-line-strong bg-surface px-2 text-note whitespace-nowrap text-muted">
            <i aria-hidden className={cn("h-2 w-3 rounded-full", SWATCHES[kind])} />
            {label} <b className="text-key text-ink">{value}</b>
        </span>
    );
}
