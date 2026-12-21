import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function ChartTooltipCard({ className, ...props }: ComponentProps<"div">) {
    return (
        <div
            role="status"
            className={cn(
                "flex min-w-32 flex-col gap-2 rounded-md border border-line-strong bg-surface-2 px-3 py-2 shadow-popover",
                className,
            )}
            {...props}
        />
    );
}
