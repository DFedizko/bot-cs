import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function WantedItemDialogFooter({ className, ...props }: ComponentProps<"footer">) {
    return <footer className={cn("flex justify-end gap-2 border-t border-line px-6 py-4", className)} {...props} />;
}
