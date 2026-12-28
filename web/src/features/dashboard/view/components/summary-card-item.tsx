import { CoinMark } from "@/shared/ui/components/coin-mark";
import { cn } from "@/shared/lib/cn";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";
import type { SummaryCard } from "../../model/summary-card";
import { SummaryCardFigure } from "./summary-card-figure";
import { SummaryCardNote } from "./summary-card-note";

const NO_PARTS = 0;

export function SummaryCardItem({ label, text, parts, coin, tone, note }: SummaryCard) {
    return (
        <li className="min-w-0">
            <article
                aria-label={label}
                className="flex h-24 flex-col gap-2 rounded-lg border border-line bg-surface-2 p-3 lg:px-4"
            >
                <header className="flex items-center gap-2">
                    <h3 className="text-label text-faint">{label}</h3>
                    {note && <SummaryCardNote label={label} note={note} />}
                </header>
                <p
                    className={cn(
                        "mt-auto flex items-center gap-2 text-heading font-mono text-ink tabular-nums lg:text-item-title lg:font-mono",
                        tone && TONE_CLASSES[tone],
                    )}
                >
                    {coin && parts.length > NO_PARTS && <CoinMark className="size-4" />}
                    {parts.length > NO_PARTS ? <SummaryCardFigure parts={parts} /> : text}
                    {parts.length > NO_PARTS && <span className="sr-only">{text}</span>}
                </p>
            </article>
        </li>
    );
}
