import { Segmented, SegmentedItem } from "@/shared/ui/components/segmented";
import { Skeleton } from "@/shared/ui/components/skeleton";
import type { CapitalForecastViewModel } from "../../view-model/hooks/useCapitalForecast";
import { DashboardPanel } from "./dashboard-panel";
import { DashboardPanelHeader } from "./dashboard-panel-header";
import { ForecastChart } from "./forecast-chart";
import { ForecastFigures } from "./forecast-figures";
import { PanelError } from "./panel-error";
import { PanelMessage } from "./panel-message";

function ForecastContent(forecast: CapitalForecastViewModel) {
    if (forecast.status === "loading")
        return <Skeleton aria-label="Loading the forecast" className="min-h-0 flex-1 rounded-md" />;
    if (forecast.status === "balance-unknown")
        return (
            <PanelError onRetry={forecast.retry}>
                The bot doesn't know this account's balance yet, so it can't forecast it.
            </PanelError>
        );
    if (forecast.status === "error")
        return <PanelError onRetry={forecast.retry}>Couldn't load the forecast.</PanelError>;
    return (
        <>
            <ForecastFigures {...forecast} />
            {forecast.status === "no-forecast" ? (
                <PanelMessage title="No forecast yet">{forecast.gapReason}</PanelMessage>
            ) : (
                <ForecastChart {...forecast} />
            )}
        </>
    );
}

export function ForecastPanel(forecast: CapitalForecastViewModel) {
    return (
        <DashboardPanel aria-labelledby="forecast-title" className="lg:col-span-2">
            <DashboardPanelHeader className="justify-between">
                <h2 id="forecast-title" className="text-heading text-ink">
                    Capital forecast
                </h2>
                <Segmented
                    aria-label="Months to forecast"
                    value={forecast.months}
                    onValueChange={forecast.selectMonths}
                >
                    {forecast.monthOptions.map(({ value, label, name }) => (
                        <SegmentedItem key={value} value={value} aria-label={name} className="px-2">
                            {label}
                        </SegmentedItem>
                    ))}
                </Segmented>
            </DashboardPanelHeader>
            <ForecastContent {...forecast} />
        </DashboardPanel>
    );
}
