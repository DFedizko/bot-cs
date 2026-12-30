import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import { findPlayedAction } from "../../../model/live/find-played-action";
import type { ShownSkin } from "../../../model/live/list-shown-skins";
import { SkinCard } from "../card/skin-card";

type CardsGridProps = {
    label: string;
    cards: ReadonlyArray<ShownSkin>;
    playingId: string | null;
    clock: Ticker;
    isStale?: boolean;
    className?: string;
};

export function CardsGrid({ label, cards, playingId, clock, isStale = false, className }: CardsGridProps) {
    return (
        <ul aria-label={label} className={cn("grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3", className)}>
            {cards.map(({ skin, moment }) => (
                <li key={skin.itemId} className="min-w-0 only:col-span-full">
                    <SkinCard
                        skin={skin}
                        moment={moment}
                        playingId={findPlayedAction(moment, playingId) && playingId}
                        isStale={isStale}
                        clock={clock}
                    />
                </li>
            ))}
        </ul>
    );
}
