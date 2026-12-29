import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function WantedItemRowDetails({ className, ...props }: ComponentProps<"div">) {
    return (
        <div
            className={cn("order-last flex basis-full flex-wrap items-center gap-2 @4xl:contents", className)}
            {...props}
        />
    );
}
