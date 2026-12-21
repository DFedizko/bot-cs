import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function DashboardPanelHeader({ className, ...props }: ComponentProps<"header">) {
    return <header className={cn("flex shrink-0 flex-wrap items-center gap-3", className)} {...props} />;
}
