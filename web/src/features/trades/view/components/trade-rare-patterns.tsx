import { ItemTag } from "@/shared/ui/components/item-tag";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/shared/ui/components/popover";
import type { TradeRow } from "../../model/trade-row";

type TradeRarePatternsProps = Pick<TradeRow, "rarePatterns" | "patternNumber">;

const OPINION = "The ranking is the collectors' opinion, not an official list.";

export function TradeRarePatterns({ rarePatterns, patternNumber }: TradeRarePatternsProps) {
    if (rarePatterns.length === 0) return null;
    return (
        <Popover>
            <PopoverTrigger
                openOnHover
                className="touch-target relative flex w-fit cursor-pointer flex-wrap gap-1 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
                {rarePatterns.map((name) => (
                    <ItemTag key={name} kind="pattern">
                        {name}
                    </ItemTag>
                ))}
            </PopoverTrigger>
            <PopoverContent align="start" className="max-w-xs gap-1">
                <PopoverTitle>Pattern {patternNumber}</PopoverTitle>
                <p className="text-helper text-muted">{OPINION}</p>
            </PopoverContent>
        </Popover>
    );
}
