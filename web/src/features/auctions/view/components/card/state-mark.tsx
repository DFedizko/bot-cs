import { cn } from "@/shared/lib/cn";
import type { CardState } from "../../../model/card/card-state";
import { STATE_ICONS } from "./state-icons";
import { STATE_TONES } from "./state-tones";

type StateMarkProps = { state: CardState; isPill?: boolean; isTiny?: boolean };

export function StateMark({ state: { icon, label, tone }, isPill = false, isTiny = false }: StateMarkProps) {
    const Icon = STATE_ICONS[icon];
    const { text, pill } = STATE_TONES[tone];
    const isWon = icon === "won" && tone === "us";
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1 whitespace-nowrap",
                isTiny ? "text-note" : "text-field-label",
                text,
                isPill && cn("h-8 gap-2 rounded-full border px-3", pill),
                isPill && isWon && "border-transparent bg-accent text-accent-ink",
            )}
        >
            <Icon aria-hidden className={isPill ? "size-4" : "size-3"} />
            {label}
        </span>
    );
}
