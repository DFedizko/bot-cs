import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function WantedItemDialogHeader({ className, ...props }: ComponentProps<"header">) {
    return <header className={cn("flex flex-col gap-1 px-6 pt-6 pr-8", className)} {...props} />;
}
