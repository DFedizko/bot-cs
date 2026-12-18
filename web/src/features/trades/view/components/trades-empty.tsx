import { ArrowLeftRight } from "lucide-react";

const ICON_STROKE = 1.8;

export function TradesEmpty() {
    return (
        <section
            aria-labelledby="trades-empty"
            className="flex flex-1 flex-col items-center justify-center gap-4 text-center"
        >
            <span
                aria-hidden
                className="mb-4 grid size-32 place-items-center rounded-full border border-dashed border-line"
            >
                <span className="grid size-22 place-items-center rounded-full border border-line-strong">
                    <span className="grid size-14 place-items-center rounded-lg border border-line-strong bg-surface-2 text-accent">
                        <ArrowLeftRight className="size-6" strokeWidth={ICON_STROKE} />
                    </span>
                </span>
            </span>
            <h2 id="trades-empty" className="text-item-title text-ink">
                No trades yet
            </h2>
            <p className="max-w-sm text-body text-muted">
                Every item the bot buys shows up here, from the purchase to the credit, with its profit and returns.
            </p>
        </section>
    );
}
