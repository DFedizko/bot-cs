import { memo } from "react";
import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import { formatCoins } from "../../../model/card/format-coins";
import { hasWear } from "../../../model/card/has-wear";
import { priceOf } from "../../../model/card/price-of";
import { toCardState } from "../../../model/card/to-card-state";
import { toCardTime } from "../../../model/card/to-card-time";
import { toPriceNote } from "../../../model/card/to-price-note";
import { toSkinName } from "../../../model/card/to-skin-name";
import type { Moment } from "../../../model/live/moment";
import { CardTimeFigure } from "./card-time-figure";
import { PriceGauge } from "./price-gauge";
import { RarityName } from "./rarity-name";
import { SkinTile } from "./skin-tile";
import { StateMark } from "./state-mark";
import { STATE_TONES } from "./state-tones";
import { StickerMark } from "./sticker-mark";
import { TimeLine } from "./time-line";
import { WearBar } from "./wear-bar";

export type SkinCardProps = {
    skin: SkinInProgress;
    moment: Moment | null;
    playingId: string | null;
    isStale: boolean;
    clock: Ticker;
};

const NO_PRICE = "–";
const GONE = ["lost", "left", "not_joined"];

export const SkinCard = memo(function SkinCardContent({ skin, moment, playingId, isStale, clock }: SkinCardProps) {
    const name = toSkinName(skin.itemName);
    const state = toCardState(skin, { moment, isStale });
    const time = toCardTime(skin);
    const priceCents = priceOf(skin);
    const { border, fill } = STATE_TONES[state.tone];
    return (
        <article
            aria-label={name.fullName}
            className={cn(
                "relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-lg border bg-surface-2 p-2 pb-4",
                border,
                isStale && "opacity-60",
            )}
        >
            <div className="flex gap-3">
                <SkinTile
                    details={skin.details}
                    name={name}
                    moment={isStale ? null : moment}
                    playingId={playingId}
                    isFaded={GONE.includes(skin.step)}
                    className="h-21 w-28 shrink-0"
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 pt-1 pr-1">
                    <div className="flex items-center justify-between gap-2">
                        <RarityName details={skin.details} weapon={name.weapon} />
                        <StateMark state={state} />
                    </div>
                    <div className="flex h-6 items-center justify-between gap-2">
                        <h3 className="truncate text-heading text-ink">
                            {name.skin}
                            {name.phase && <span className="text-muted"> {name.phase}</span>}
                        </h3>
                        <ul aria-label="Stickers" className="flex shrink-0 gap-px empty:hidden">
                            {skin.details?.stickers?.map((sticker, index) => (
                                <StickerMark key={index} sticker={sticker} />
                            ))}
                        </ul>
                    </div>
                    {hasWear(skin.itemName, skin.details) && <WearBar details={skin.details} />}
                </div>
            </div>
            <div className="flex items-end gap-3 px-1">
                <p className="flex min-w-24 shrink-0 flex-col gap-2">
                    <b className="text-amount text-ink">{priceCents === null ? NO_PRICE : formatCoins(priceCents)}</b>
                    <span className="text-note whitespace-nowrap text-muted">{toPriceNote(skin, isStale)}</span>
                </p>
                <PriceGauge skin={skin} fillClass={fill} />
                <CardTimeFigure time={time} clock={clock} isStale={isStale} />
            </div>
            <TimeLine time={time} clock={clock} isStale={isStale} />
        </article>
    );
});
