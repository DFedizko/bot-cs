import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import { DialogTitle } from "@/shared/ui/components/dialog";

export function WantedItemDialogTitle({ className, ...props }: ComponentProps<typeof DialogTitle>) {
    return <DialogTitle className={cn("text-heading text-ink", className)} {...props} />;
}
