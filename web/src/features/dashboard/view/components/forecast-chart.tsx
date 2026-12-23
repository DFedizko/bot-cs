import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { Chart } from "@/shared/ui/components/chart";
import type { CapitalForecastViewModel } from "../../view-model/hooks/useCapitalForecast";
import { AxisAmountTick } from "./axis-amount-tick";
import { CHART_COLORS } from "./chart-colors";
import { CHART_MOTION } from "./chart-motion";
import { ChartDataTable } from "./chart-data-table";
import { ForecastTooltip } from "./forecast-tooltip";

const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];
const AXIS_WIDTH = 64;
const EVERY_TICK = 0;
const TICK_GAP = 8;
const NO_LABEL = "";
const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };
const DASHES = "3 3";
const ACTIVE_OPACITY = 1;
const RESTING_OPACITY = 0.75;

type ForecastChartProps = Pick<CapitalForecastViewModel, "bars" | "startingValue" | "currency">;

export function ForecastChart({ bars, startingValue, currency }: ForecastChartProps) {
    return (
        <figure aria-label="Expected capital per month" className="flex min-h-0 flex-1 flex-col">
            <Chart>
                <BarChart data={bars} margin={MARGIN} accessibilityLayer>
                    <CartesianGrid vertical={false} strokeDasharray={DASHES} />
                    <XAxis
                        dataKey="month"
                        tickFormatter={(key) => bars.find(({ month }) => month === key)?.tick ?? NO_LABEL}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={TICK_GAP}
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        width={AXIS_WIDTH}
                        interval={EVERY_TICK}
                        tick={<AxisAmountTick currency={currency} width={AXIS_WIDTH} />}
                    />
                    {startingValue !== null && (
                        <ReferenceLine y={startingValue} stroke={CHART_COLORS.line} strokeDasharray={DASHES} />
                    )}
                    <Tooltip content={<ForecastTooltip />} />
                    <Bar
                        dataKey="value"
                        radius={BAR_RADIUS}
                        fillOpacity={RESTING_OPACITY}
                        activeBar={{ fillOpacity: ACTIVE_OPACITY }}
                        animationDuration={CHART_MOTION.durationMs}
                        animationEasing={CHART_MOTION.easing}
                    >
                        {bars.map(({ month, tone }) => (
                            <Cell
                                key={month}
                                fill={tone === "negative" ? CHART_COLORS.negative : CHART_COLORS.positive}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </Chart>
            <ChartDataTable
                headers={["Month", "Capital"]}
                rows={bars.map(({ month, title, text }) => ({ key: month, name: title, text }))}
            />
        </figure>
    );
}
