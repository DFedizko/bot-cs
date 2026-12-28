import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function PaginationControls({ className, ...props }: ComponentProps<"div">) {
    return (
        <div
            className={cn(
                "ml-auto flex items-center gap-3 max-sm:w-full max-sm:justify-between max-sm:gap-1",
                className,
            )}
            {...props}
        />
    );
}
