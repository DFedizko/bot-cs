import { cn } from "@/shared/lib/cn";
import { AppMark } from "@/shared/ui/components/app-mark";

type RarityReelProps = { isSpinning: boolean };

const LAPS = [1, 2, 3, 4, 5];
const LAP = [
    "rarity-tile-milspec",
    "rarity-tile-industrial",
    "rarity-tile-restricted",
    "rarity-tile-milspec",
    "rarity-tile-consumer",
    "rarity-tile-contraband",
    "rarity-tile-milspec",
    "rarity-tile-industrial",
    "rarity-tile-covert",
    "rarity-tile-milspec",
    "rarity-tile-restricted",
    "rarity-tile-classified",
];

export function RarityReel({ isSpinning }: RarityReelProps) {
    return (
        <div aria-hidden className="relative flex w-full justify-center py-3">
            <div className="flex w-full justify-center overflow-hidden reel-fade">
                <ul
                    className={cn(
                        "flex shrink-0 gap-3 reel-pitch-31 sm:reel-pitch-43",
                        isSpinning ? "reel-spin" : "reel-settle",
                    )}
                >
                    {LAPS.flatMap((lap) =>
                        LAP.map((tile, position) => (
                            <li
                                key={`${lap}-${position}`}
                                className={cn("size-28 shrink-0 rounded-md bg-surface-2 sm:size-40", tile)}
                            />
                        )),
                    )}
                </ul>
            </div>
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-accent" />
            <AppMark className="absolute top-1/2 left-1/2 size-16 -translate-1/2 rounded-xl sm:size-20" />
        </div>
    );
}
