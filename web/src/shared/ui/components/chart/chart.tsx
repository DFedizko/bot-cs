import { ResponsiveContainer } from "recharts";
import type { ComponentProps, ReactElement } from "react";
import { cn } from "@/shared/lib/cn";

const INITIAL_DIMENSION = { width: 480, height: 240 } as const;

type ChartProps = ComponentProps<"figure"> & { children: ReactElement };

export function Chart({ className, children, ...props }: ChartProps) {
    return (
        <figure
            data-slot="chart"
            className={cn(
                "relative m-0 min-h-0 min-w-0 flex-1 text-key text-faint [&_.recharts-cartesian-axis-tick_text]:fill-faint [&_.recharts-cartesian-grid_line]:stroke-line [&_.recharts-layer]:outline-hidden [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-surface-3 [&_.recharts-surface]:outline-hidden",
                className,
            )}
            {...props}
        >
            <ResponsiveContainer initialDimension={INITIAL_DIMENSION}>{children}</ResponsiveContainer>
        </figure>
    );
}
