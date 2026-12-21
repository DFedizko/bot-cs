import { CoinMark } from "@/shared/ui/components/coin-mark";
import { cn } from "@/shared/lib/cn";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";
import type { SummaryCard } from "../../model/summary-card";
import { SummaryCardFigure } from "./summary-card-figure";

const NO_PARTS = 0;

export function SummaryCardItem({ label, text, parts, coin, tone, note }: SummaryCard) {
    return (
        <li className="min-w-0">
            <article
                aria-label={label}
                className="flex h-full flex-col gap-3 rounded-lg border border-line bg-surface-2 px-4 py-3"
            >
                <h3 className="truncate text-label text-faint">{label}</h3>
                <p
                    className={cn(
                        "flex items-center gap-2 text-item-title font-mono text-ink tabular-nums",
                        tone && TONE_CLASSES[tone],
                    )}
                >
                    {coin && parts.length > NO_PARTS && <CoinMark className="size-4" />}
                    {parts.length > NO_PARTS ? <SummaryCardFigure parts={parts} /> : text}
                    {parts.length > NO_PARTS && <span className="sr-only">{text}</span>}
                </p>
                {note && <p className="truncate text-helper text-faint">{note}</p>}
            </article>
        </li>
    );
}
