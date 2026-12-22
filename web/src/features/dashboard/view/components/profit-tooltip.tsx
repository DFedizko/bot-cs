import type { TooltipContentProps } from "recharts";
import { cn } from "@/shared/lib/cn";
import { ChartTooltipCard, ChartTooltipTitle, ChartTooltipValue } from "@/shared/ui/components/chart";
import { CoinMark } from "@/shared/ui/components/coin-mark";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";
import type { ProfitPoint } from "../../model/profit-point";

type ProfitTooltipProps = Partial<TooltipContentProps<number, string>>;

export function ProfitTooltip({ active, payload }: ProfitTooltipProps) {
    const point = payload?.[0]?.payload as ProfitPoint | undefined;
    if (!active || !point) return null;
    return (
        <ChartTooltipCard>
            <ChartTooltipTitle>{point.title}</ChartTooltipTitle>
            <ChartTooltipValue className={cn("flex items-center gap-1", point.tone && TONE_CLASSES[point.tone])}>
                {point.coin && <CoinMark />}
                {point.text}
            </ChartTooltipValue>
        </ChartTooltipCard>
    );
}
