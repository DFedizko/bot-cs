import { cn } from "@/shared/lib/cn";
import { ItemTag } from "@/shared/ui/components/item-tag";
import { RarityTile, RarityTileImage } from "@/shared/ui/components/rarity-tile";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import type { Moment } from "../../../model/live/moment";
import { toPattern } from "../../../model/card/to-pattern";
import type { SkinName } from "../../../model/card/to-skin-name";
import { toToneOfRarity } from "../../../model/card/to-tone-of-rarity";
import { ActionMotion } from "../action-motion";
import { PatternTag } from "./pattern-tag";

type SkinTileProps = {
    details: SkinInProgress["details"];
    name: SkinName;
    moment?: Moment | null;
    isPlaying?: boolean;
    isFaded?: boolean;
    isLarge?: boolean;
    className?: string;
};

const NO_PICTURE = "No picture";
const SMALL_IMAGE = 192;
const LARGE_IMAGE = 512;

export function SkinTile(props: SkinTileProps) {
    const { details, name, moment, isPlaying = false, isFaded = false, isLarge = false, className } = props;
    const pattern = toPattern(details);
    const hasTags = name.isStatTrak || name.isSouvenir;
    const imageUrl = details?.imageUrl ?? null;
    return (
        <RarityTile
            tone={toToneOfRarity(details?.rarity ?? null)}
            className={cn("overflow-hidden rounded-md p-2", className)}
        >
            <RarityTileImage
                src={imageUrl}
                size={isLarge ? LARGE_IMAGE : SMALL_IMAGE}
                className={cn(
                    "absolute inset-2 m-auto max-h-full max-w-full object-contain",
                    isLarge ? "size-11/12" : "h-16 w-24",
                    !isLarge && hasTags && "top-6 h-12",
                    (isFaded || moment) && "opacity-40",
                )}
            />
            {imageUrl === null && !moment && <span className="text-note text-muted">{NO_PICTURE}</span>}
            {moment && (
                <ActionMotion
                    key={moment.entryId}
                    action={moment.action}
                    still={!isPlaying}
                    className="relative w-20"
                />
            )}
            {!moment && (
                <span className="absolute top-1 left-1 flex flex-wrap gap-1">
                    {name.isStatTrak && <ItemTag kind="stattrak">StatTrak™</ItemTag>}
                    {name.isSouvenir && <ItemTag kind="souvenir">Souvenir</ItemTag>}
                </span>
            )}
            {pattern && !moment && (
                <span className={cn("absolute", isLarge ? "bottom-2 left-2" : "bottom-1 left-1")}>
                    <PatternTag pattern={pattern} />
                </span>
            )}
        </RarityTile>
    );
}
