import { cn } from "@/shared/lib/cn";
import { MoneyAmount } from "@/shared/ui/components/money-amount";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";
import type { CapitalForecastViewModel } from "../../view-model/hooks/useCapitalForecast";

type ForecastFiguresProps = Pick<CapitalForecastViewModel, "startingCapital" | "growth">;

export function ForecastFigures({ startingCapital, growth }: ForecastFiguresProps) {
    return (
        <dl className="flex flex-wrap items-baseline gap-4">
            <div className="flex items-baseline gap-2">
                <dt className="text-label text-faint">Starting capital</dt>
                <dd className="text-figure text-ink">{startingCapital && <MoneyAmount money={startingCapital} />}</dd>
            </div>
            {growth && (
                <div className="flex items-baseline gap-2">
                    <dt className="text-label text-faint">Growth</dt>
                    <dd className={cn("text-figure text-ink", growth.tone && TONE_CLASSES[growth.tone])}>
                        {growth.text}
                    </dd>
                </div>
            )}
        </dl>
    );
}
