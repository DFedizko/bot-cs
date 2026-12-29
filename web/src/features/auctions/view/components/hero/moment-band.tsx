import type { AuctionAction } from "../../../model/auction-action";
import { formatCoins } from "../../../model/card/format-coins";
import type { Moment } from "../../../model/live/moment";
import { cn } from "@/shared/lib/cn";
import { ActionMotion } from "../action-motion";
import { STATE_TONES } from "../card/state-tones";
import { MOMENT_WORDS } from "./moment-words";

type MomentBandProps = { moment: Moment; playingId: string | null };
type MomentPartProps = { entryId: string; action: AuctionAction; priceCents: number | null; playingId: string | null };

function MomentPart({ entryId, action, priceCents, playingId }: MomentPartProps) {
    const { title, tone, priceLabel } = MOMENT_WORDS[action];
    return (
        <div className="flex min-w-0 items-center gap-4">
            <ActionMotion key={entryId} action={action} still={playingId !== entryId} className="w-24 shrink-0" />
            <p className="flex min-w-0 flex-col gap-1">
                <b className={cn("text-heading", STATE_TONES[tone].text)}>{title}</b>
                {priceCents !== null && (
                    <span className="text-helper text-muted">
                        {priceLabel}: <span className="text-figure text-ink">{formatCoins(priceCents)}</span>
                    </span>
                )}
            </p>
        </div>
    );
}

export function MomentBand({ moment, playingId }: MomentBandProps) {
    const { passedBid, respondedInMs, isWaitingItsTurn } = moment;
    return (
        <div className="flex flex-wrap items-center justify-evenly gap-x-6 gap-y-2 rounded-md bg-surface px-4 py-3">
            {passedBid && <MomentPart {...passedBid} action="outbid" playingId={playingId} />}
            {passedBid && respondedInMs !== null && !isWaitingItsTurn && (
                <span className="flex w-24 flex-col items-center gap-2 text-figure text-ink">
                    {respondedInMs} ms
                    <i aria-hidden className="thin-line w-full rounded-full bg-linear-to-r from-warning to-accent" />
                </span>
            )}
            {!isWaitingItsTurn && <MomentPart {...moment} playingId={playingId} />}
        </div>
    );
}
