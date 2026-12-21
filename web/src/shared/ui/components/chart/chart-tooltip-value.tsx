import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function ChartTooltipValue({ className, ...props }: ComponentProps<"p">) {
    return <p className={cn("text-figure text-ink", className)} {...props} />;
}
