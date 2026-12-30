import { useTicking } from "@/shared/hooks/useTicking";
import type { Ticker } from "@/shared/lib/time/ticker";
import { formatAgo } from "../../../model/card/format-ago";
import type { ShownSkin } from "../../../model/live/list-shown-skins";
import { CardsGrid } from "./cards-grid";
import { SectionHeading } from "./section-heading";

type LastKnownProps = { cards: ReadonlyArray<ShownSkin>; since: number; clock: Ticker };

const LABEL = "Last known";
const WARNING = "Prices and times may have changed";
const NOW = "now";

export function LastKnown({ cards, since, clock }: LastKnownProps) {
    const age = useTicking(clock, (now) => formatAgo(now - since));
    return (
        <section aria-label={LABEL} className="flex shrink-0 flex-col gap-3">
            <SectionHeading title={age === NOW ? `${LABEL}, just now` : `${LABEL}, ${age} ago`} note={WARNING} />
            <CardsGrid label={LABEL} cards={cards} playingId={null} clock={clock} isStale />
        </section>
    );
}
