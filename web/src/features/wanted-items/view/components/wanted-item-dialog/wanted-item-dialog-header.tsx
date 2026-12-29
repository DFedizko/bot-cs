import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function WantedItemDialogHeader({ className, ...props }: ComponentProps<"header">) {
    return (
        <header className={cn("flex flex-col gap-1 px-4 pt-4 pr-8 sm:px-6 sm:pt-6 sm:pr-8", className)} {...props} />
    );
}
