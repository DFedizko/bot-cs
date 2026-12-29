import type { Ticker } from "@/shared/lib/time/ticker";
import type { ShownSkin } from "../../../model/live/list-shown-skins";
import type { Moment } from "../../../model/live/moment";
import { HeroCard } from "../hero/hero-card";
import { WonCard } from "../hero/won-card";
import { CardsGrid } from "./cards-grid";

type LiveAuctionsProps = { auctions: ReadonlyArray<ShownSkin>; playingId: string | null; clock: Ticker };

const MOST_WITH_HERO = 3;
const LABEL = "Live auctions";

const chooseHero = (auctions: ReadonlyArray<ShownSkin>) =>
    auctions.find(({ skin }) => skin.step === "won") ?? auctions[0];

const isMotionOf = (moment: Moment | null, playingId: string | null) =>
    moment !== null && (moment.entryId === playingId || moment.passedBid?.entryId === playingId);

export function LiveAuctions({ auctions, playingId, clock }: LiveAuctionsProps) {
    if (auctions.length > MOST_WITH_HERO)
        return <CardsGrid label={LABEL} cards={auctions} playingId={playingId} clock={clock} />;
    const hero = chooseHero(auctions);
    const { skin, moment } = hero;
    const others = auctions.filter((auction) => auction !== hero);
    return (
        <>
            {skin.step === "won" ? (
                <WonCard key={skin.itemId} skin={skin} isPlaying={moment?.entryId === playingId} />
            ) : (
                <HeroCard
                    key={skin.itemId}
                    skin={skin}
                    moment={moment}
                    playingId={isMotionOf(moment, playingId) ? playingId : null}
                    clock={clock}
                />
            )}
            {others.length > 0 && <CardsGrid label={LABEL} cards={others} playingId={playingId} clock={clock} />}
        </>
    );
}
