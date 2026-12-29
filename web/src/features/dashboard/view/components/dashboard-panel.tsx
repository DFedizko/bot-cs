import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function DashboardPanel({ className, ...props }: ComponentProps<"section">) {
    return (
        <section
            className={cn(
                "flex min-h-0 min-w-0 flex-col gap-3 rounded-lg border border-line bg-surface-2 p-4 max-xl:*:last:h-60 max-xl:*:last:flex-none",
                className,
            )}
            {...props}
        />
    );
}
