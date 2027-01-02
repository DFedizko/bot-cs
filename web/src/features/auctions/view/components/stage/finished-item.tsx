import { memo } from "react";
import { useTicking } from "@/shared/hooks/useTicking";
import { cn } from "@/shared/lib/cn";
import type { Ticker } from "@/shared/lib/time/ticker";
import { RarityTileImage } from "@/shared/ui/components/rarity-tile";
import type { FinishedSkin } from "../../../model/activity/finished-skin";
import { formatAgo } from "../../../model/card/format-ago";
import { toFinishedResult } from "../../../model/card/to-finished-result";
import { toSkinName } from "../../../model/card/to-skin-name";
import { StateMark } from "../card/state-mark";

type FinishedItemProps = { skin: FinishedSkin; clock: Ticker };

const IMAGE_SIZE = 96;

const describeLooks = (details: FinishedSkin["details"]) =>
    [details?.rarity, details?.wearName].filter(Boolean).join(", ");

export const FinishedItem = memo(function FinishedItemContent({ skin, clock }: FinishedItemProps) {
    const { state, amount, isProfit } = toFinishedResult(skin);
    const looks = describeLooks(skin.details);
    const ago = useTicking(clock, (now) => formatAgo(now - skin.endedAt));
    return (
        <li className="flex min-w-0 items-center gap-2 rounded-md bg-surface-2 p-2">
            <span className="grid h-9 w-8 shrink-0 place-items-center">
                <RarityTileImage
                    src={skin.details?.imageUrl ?? null}
                    size={IMAGE_SIZE}
                    className="max-h-full max-w-full"
                />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="truncate text-field-label text-ink">{toSkinName(skin.itemName).fullName}</p>
                {looks && <p className="truncate text-note text-muted">{looks}</p>}
                <p className="flex flex-wrap items-center gap-1">
                    <StateMark state={state} isTiny />
                    <span className={cn("text-key whitespace-nowrap text-ink", isProfit && "text-positive")}>
                        {amount}
                    </span>
                    <span className="ml-auto text-note whitespace-nowrap text-muted">{ago}</span>
                </p>
            </div>
        </li>
    );
});
