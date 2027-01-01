import { memo } from "react";
import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import type { AuctionAction } from "../../../model/auction-action";
import { hasWear } from "../../../model/card/has-wear";
import { toCardState } from "../../../model/card/to-card-state";
import { toCardTime } from "../../../model/card/to-card-time";
import { toSkinName } from "../../../model/card/to-skin-name";
import type { Moment } from "../../../model/live/moment";
import { RarityName } from "../card/rarity-name";
import { SkinTile } from "../card/skin-tile";
import { StateMark } from "../card/state-mark";
import { STATE_TONES } from "../card/state-tones";
import { StickerMark } from "../card/sticker-mark";
import { TimeLine } from "../card/time-line";
import { WearBar } from "../card/wear-bar";
import { BidLadder } from "./bid-ladder";
import { HeroFacts } from "./hero-facts";
import { HeroFigures } from "./hero-figures";
import { MomentBand } from "./moment-band";

type HeroCardProps = { skin: SkinInProgress; moment: Moment | null; playingId: string | null; clock: Ticker };

const BID_ACTIONS: ReadonlyArray<AuctionAction> = ["bid_placed", "outbid", "counter_bid"];

export const HeroCard = memo(function HeroCardContent({ skin, moment, playingId, clock }: HeroCardProps) {
    const { details } = skin;
    const isPlaying = moment !== null && playingId !== null;
    const name = toSkinName(skin.itemName);
    const state = toCardState(skin, { moment, isStale: false });
    const time = toCardTime(skin);
    const stickers = details?.stickers ?? [];
    return (
        <article
            aria-label={name.fullName}
            className={cn(
                "relative flex flex-1 shrink-0 flex-col gap-4 overflow-hidden rounded-lg border bg-surface-2 p-3 pb-4",
                STATE_TONES[state.tone].border,
            )}
        >
            <div className="flex flex-1 flex-col gap-4 @xl:flex-row @xl:gap-6">
                <div className="flex shrink-0 flex-col gap-4 @xl:w-48 @3xl:w-66">
                    <SkinTile
                        details={details}
                        name={name}
                        isLarge
                        className="h-36 @xl:h-auto @xl:min-h-36 @xl:flex-1"
                    />
                    {hasWear(skin.itemName, details) && <WearBar details={details} hasScale />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-4 pt-1">
                    <header className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-col gap-2">
                            <RarityName details={details} />
                            <h2 className="text-item-title text-ink">
                                {name.fullName}
                                {name.phase && <span className="text-muted"> {name.phase}</span>}
                            </h2>
                        </div>
                        <StateMark state={state} isPill />
                    </header>
                    <HeroFigures skin={skin} time={time} clock={clock} />
                    <BidLadder skin={skin} isFresh={isPlaying && BID_ACTIONS.includes(moment.action)} />
                </div>
            </div>
            {moment && <MomentBand moment={moment} playingId={playingId} />}
            {stickers.length > 0 && (
                <ul aria-label="Stickers" className="grid grid-cols-2 gap-3 @xl:grid-cols-5">
                    {stickers.map((sticker, index) => (
                        <StickerMark key={index} sticker={sticker} hasName />
                    ))}
                </ul>
            )}
            <HeroFacts skin={skin} />
            <TimeLine time={time} clock={clock} isLarge />
        </article>
    );
});
