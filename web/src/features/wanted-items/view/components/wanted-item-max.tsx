import { Coins } from "lucide-react";
import type { ReactNode } from "react";
import type { MaxDescription } from "../../model/describe-max";
import { MaxBadge, MaxBadgeValue } from "./max-badge";

type WantedItemMaxProps = { max: MaxDescription; children?: ReactNode };

const COIN_STROKE = 2;

export function WantedItemMax({ max, children }: WantedItemMaxProps) {
    return (
        <MaxBadge tone={max.tone} className="group-data-[enabled=false]/item:opacity-45">
            {max.coin && (
                <Coins aria-hidden className="size-3 shrink-0 text-rarity-contraband" strokeWidth={COIN_STROKE} />
            )}
            <MaxBadgeValue>{max.value}</MaxBadgeValue>
            {children}
        </MaxBadge>
    );
}
