import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function ChartTooltipTitle({ className, ...props }: ComponentProps<"p">) {
    return <p className={cn("text-label text-faint", className)} {...props} />;
}
