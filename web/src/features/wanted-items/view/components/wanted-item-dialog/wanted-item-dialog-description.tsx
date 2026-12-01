import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import { DialogDescription } from "@/shared/ui/components/dialog";

export function WantedItemDialogDescription({ className, ...props }: ComponentProps<typeof DialogDescription>) {
    return <DialogDescription className={cn("text-helper text-muted", className)} {...props} />;
}
