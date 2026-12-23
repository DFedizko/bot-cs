import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { Chart } from "@/shared/ui/components/chart";
import type { ProfitChartViewModel } from "../../view-model/hooks/useProfitChart";
import { AxisAmountTick } from "./axis-amount-tick";
import { CHART_COLORS } from "./chart-colors";
import { CHART_MOTION } from "./chart-motion";
import { ChartDataTable } from "./chart-data-table";
import { ProfitTooltip } from "./profit-tooltip";

const AREA_OPACITY = 0.32;
const CLEAR = 0;
const TOP = 0;
const BOTTOM = 1;
const STROKE_WIDTH = 2;
const ACTIVE_DOT_RADIUS = 5;
const AXIS_WIDTH = 64;
const EVERY_TICK = 0;
const TICK_GAP = 24;
const NO_LABEL = "";
const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };
const DASHES = "3 3";

type ProfitChartProps = Pick<ProfitChartViewModel, "points" | "bucketLabel" | "zeroOffset" | "lineTone" | "currency">;

export function ProfitChart({ points, bucketLabel, zeroOffset, lineTone, currency }: ProfitChartProps) {
    const id = useId();
    const strokeId = `${id}-stroke`;
    const fillId = `${id}-fill`;
    return (
        <figure
            aria-label={`Realized profit per ${bucketLabel.toLowerCase()}`}
            className="flex min-h-0 flex-1 flex-col"
        >
            <Chart>
                <AreaChart data={points} margin={MARGIN} accessibilityLayer>
                    <defs>
                        <linearGradient id={strokeId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset={zeroOffset} stopColor={CHART_COLORS.positive} />
                            <stop offset={zeroOffset} stopColor={CHART_COLORS.negative} />
                        </linearGradient>
                        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset={TOP} stopColor={CHART_COLORS.positive} stopOpacity={AREA_OPACITY} />
                            <stop offset={zeroOffset} stopColor={CHART_COLORS.positive} stopOpacity={CLEAR} />
                            <stop offset={zeroOffset} stopColor={CHART_COLORS.negative} stopOpacity={CLEAR} />
                            <stop offset={BOTTOM} stopColor={CHART_COLORS.negative} stopOpacity={AREA_OPACITY} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray={DASHES} />
                    <XAxis
                        dataKey="bucket"
                        tickFormatter={(key) => points.find(({ bucket }) => bucket === key)?.tick ?? NO_LABEL}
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
                    <ReferenceLine y={0} stroke={CHART_COLORS.line} />
                    <Tooltip
                        cursor={{ stroke: CHART_COLORS.line, strokeDasharray: DASHES }}
                        content={<ProfitTooltip />}
                    />
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke={lineTone ? CHART_COLORS[lineTone] : `url(#${strokeId})`}
                        strokeWidth={STROKE_WIDTH}
                        fill={`url(#${fillId})`}
                        activeDot={{ r: ACTIVE_DOT_RADIUS, stroke: CHART_COLORS.surface, fill: CHART_COLORS.accent }}
                        animationDuration={CHART_MOTION.durationMs}
                        animationEasing={CHART_MOTION.easing}
                    />
                </AreaChart>
            </Chart>
            <ChartDataTable
                headers={[bucketLabel, "Profit"]}
                rows={points.map(({ bucket, title, text }) => ({ key: bucket, name: title, text }))}
            />
        </figure>
    );
}
