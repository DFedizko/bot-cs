import type { Ticker } from "@/shared/lib/time/ticker";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import type { CardTime } from "../../../model/card/to-card-time";
import { formatCoins } from "../../../model/card/format-coins";
import { priceOf } from "../../../model/card/price-of";
import { toPriceOwner } from "../../../model/card/to-price-owner";
import { toRoom } from "../../../model/card/to-room";
import { CardTimeFigure } from "../card/card-time-figure";

type HeroFiguresProps = { skin: SkinInProgress; time: CardTime; clock: Ticker };

const NO_PRICE = "–";

export function HeroFigures({ skin, time, clock }: HeroFiguresProps) {
    const priceCents = priceOf(skin);
    const room = toRoom(skin);
    return (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <p className="flex flex-col gap-2">
                <b className="text-amount-xl text-ink @3xl:text-amount-hero">
                    {priceCents === null ? NO_PRICE : formatCoins(priceCents)}
                </b>
                <span className="text-helper text-muted">{toPriceOwner(skin)}</span>
            </p>
            {room && (
                <p className="flex items-baseline gap-2 @max-3xl:order-last @max-3xl:w-full @3xl:flex-col">
                    <b className="text-amount text-ink @3xl:text-amount-lg">{room.amount}</b>
                    <span className="text-helper text-muted">{room.note}</span>
                </p>
            )}
            <span className="ml-auto">
                <CardTimeFigure time={time} clock={clock} isStale={false} isLarge />
            </span>
        </div>
    );
}
