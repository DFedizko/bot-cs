import type { TooltipContentProps } from "recharts";
import { cn } from "@/shared/lib/cn";
import { ChartTooltipCard, ChartTooltipTitle, ChartTooltipValue } from "@/shared/ui/components/chart";
import { CoinMark } from "@/shared/ui/components/coin-mark";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";
import type { ForecastBar } from "../../model/forecast-bar";

type ForecastTooltipProps = Partial<TooltipContentProps<number, string>>;

export function ForecastTooltip({ active, payload }: ForecastTooltipProps) {
    const bar = payload?.[0]?.payload as ForecastBar | undefined;
    if (!active || !bar) return null;
    return (
        <ChartTooltipCard>
            <ChartTooltipTitle>{bar.title}</ChartTooltipTitle>
            <ChartTooltipValue className="flex items-center gap-1">
                {bar.coin && <CoinMark />}
                {bar.text}
            </ChartTooltipValue>
            <p className={cn("text-helper text-muted", bar.tone && TONE_CLASSES[bar.tone])}>{bar.profitText} profit</p>
        </ChartTooltipCard>
    );
}
