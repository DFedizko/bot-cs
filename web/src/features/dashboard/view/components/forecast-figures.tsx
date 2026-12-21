import { MoneyAmount } from "@/shared/ui/components/money-amount";
import type { CapitalForecastViewModel } from "../../view-model/hooks/useCapitalForecast";

type ForecastFiguresProps = Pick<CapitalForecastViewModel, "startingCapital" | "growthText">;

export function ForecastFigures({ startingCapital, growthText }: ForecastFiguresProps) {
    return (
        <dl className="flex shrink-0 flex-wrap gap-6">
            <div className="flex flex-col gap-1">
                <dt className="text-label text-faint">Starting capital</dt>
                <dd className="text-figure text-ink">{startingCapital && <MoneyAmount money={startingCapital} />}</dd>
            </div>
            {growthText && (
                <div className="flex flex-col gap-1">
                    <dt className="text-label text-faint">Growth</dt>
                    <dd className="text-figure text-positive">{growthText}</dd>
                </div>
            )}
        </dl>
    );
}
