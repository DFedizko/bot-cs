import { cn } from "@/shared/lib/cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/components/tooltip";
import type { TradeLock } from "../../model/trade-lock";

type TradeTimeLeftProps = { lock: TradeLock | null; className?: string };

export function TradeTimeLeft({ lock, className }: TradeTimeLeftProps) {
    if (!lock) return null;
    return (
        <Tooltip>
            <TooltipTrigger
                aria-label={`${lock.timeLeft}, ends ${lock.endsOn}`}
                className={cn(
                    "touch-target relative w-fit cursor-default rounded-sm text-xs text-faint tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    className,
                )}
            >
                {lock.timeLeft}
            </TooltipTrigger>
            <TooltipContent side="bottom">Ends {lock.endsOn}</TooltipContent>
        </Tooltip>
    );
}
