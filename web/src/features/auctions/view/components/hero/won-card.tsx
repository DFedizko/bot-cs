import { memo } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/shared/lib/cn";
import { ItemTag } from "@/shared/ui/components/item-tag";
import { RarityTileImage } from "@/shared/ui/components/rarity-tile";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import { formatCoins } from "../../../model/card/format-coins";
import { hasWear } from "../../../model/card/has-wear";
import { priceOf } from "../../../model/card/price-of";
import { STEP_STATES } from "../../../model/card/step-states";
import { toFacts } from "../../../model/card/to-facts";
import { toPattern } from "../../../model/card/to-pattern";
import { toRoom } from "../../../model/card/to-room";
import { toSkinName } from "../../../model/card/to-skin-name";
import { PatternTag } from "../card/pattern-tag";
import { StateMark } from "../card/state-mark";
import { SteamMark } from "../marks/steam-mark";

type WonCardProps = { skin: SkinInProgress; isPlaying: boolean };

const IMAGE_SIZE = 512;
const PRICE_NOT_KNOWN = "Price not known";
const NO_FLOAT = "no float given";
const NO_WEAR = "Wear not given";
const FLOAT_DIGITS = 7;
const RING_GROWTH = 34;
const RING_WIDTH = 424;
const RING_HEIGHT = 184;
const RING_OPACITIES = [1, 0.85, 0.6, 0.4, 0.25, 0.14];
const RING_TILT = "rotate(17)";
const RING_LINE = 2.6;

const ringBox = (ring: number) => {
    const width = RING_WIDTH + 2 * ring * RING_GROWTH;
    const height = RING_HEIGHT + 2 * ring * RING_GROWTH;
    return { x: -width / 2, y: -height / 2, width, height, rx: height / 2 };
};

const describeWear = (details: SkinInProgress["details"]) => {
    const float = details?.wearFloat?.toFixed(FLOAT_DIGITS);
    if (float && !details?.wearName) return float;
    return `${details?.wearName ?? NO_WEAR}, ${float ?? NO_FLOAT}`;
};

export const WonCard = memo(function WonCardContent({ skin, isPlaying }: WonCardProps) {
    const name = toSkinName(skin.itemName);
    const priceCents = priceOf(skin);
    const room = toRoom(skin);
    const pattern = toPattern(skin.details);
    const facts = toFacts(skin);
    return (
        <article
            aria-label={name.fullName}
            className="flex flex-1 shrink-0 flex-col overflow-hidden rounded-lg border border-accent bg-surface-2"
        >
            <div className="flex flex-1 flex-col overflow-hidden @xl:flex-row">
                <div className="relative grid min-h-56 flex-1 place-items-center">
                    <svg
                        aria-hidden
                        viewBox="-400 -400 800 800"
                        strokeWidth={RING_LINE}
                        className="absolute top-1/2 left-1/2 size-110 -translate-1/2 overflow-visible fill-none stroke-accent @3xl:size-180"
                    >
                        <g transform={RING_TILT}>
                            {RING_OPACITIES.map((opacity, ring) => (
                                <rect
                                    key={opacity}
                                    {...ringBox(ring)}
                                    style={{ "--ring": ring, "--ring-opacity": opacity } as CSSProperties}
                                    className={cn("won-ring", !isPlaying && "won-ring-still")}
                                />
                            ))}
                        </g>
                    </svg>
                    <RarityTileImage
                        src={skin.details?.imageUrl ?? null}
                        size={IMAGE_SIZE}
                        className="relative w-52 @3xl:w-80"
                    />
                </div>
                <div className="relative flex flex-1 flex-col items-start justify-center gap-4 bg-linear-to-r from-transparent to-surface-2 to-10% p-6">
                    <StateMark state={STEP_STATES.won} isPill />
                    <h2 className="text-page-title text-ink">
                        {name.fullName}
                        {name.phase && <span className="text-muted"> {name.phase}</span>}
                    </h2>
                    <p className="flex flex-wrap items-center gap-2 text-helper text-muted empty:hidden">
                        {hasWear(skin.itemName, skin.details) && describeWear(skin.details)}
                        {name.isStatTrak && <ItemTag kind="stattrak">StatTrak™</ItemTag>}
                        {name.isSouvenir && <ItemTag kind="souvenir">Souvenir</ItemTag>}
                        {pattern && <PatternTag pattern={pattern} />}
                    </p>
                    <p className="flex flex-col gap-2">
                        <b className="text-amount-xl text-ink @3xl:text-amount-hero">
                            {priceCents === null ? PRICE_NOT_KNOWN : formatCoins(priceCents)}
                        </b>
                        {room && (
                            <span className="text-body text-ink">
                                {room.amount} {room.note}
                            </span>
                        )}
                    </p>
                    <dl className="flex flex-wrap gap-x-6 gap-y-3">
                        {facts.map(({ label, figure, note }) => (
                            <div key={label} className="flex flex-col gap-1">
                                <dt className="text-note text-muted">{label}</dt>
                                <dd className="text-helper text-muted">
                                    <b className="text-figure text-ink">{figure}</b> {note}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
            <p className="flex items-center gap-3 border-t border-line px-4 py-3 text-helper text-ink">
                <SteamMark className="size-6 shrink-0" />
                Next, the seller sends the skin in a Steam offer.
            </p>
        </article>
    );
});
