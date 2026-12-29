import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function WantedItemDialogBody({ className, ...props }: ComponentProps<"section">) {
    return <section className={cn("flex flex-col gap-6 p-4 sm:p-6", className)} {...props} />;
}
