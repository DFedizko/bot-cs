import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Dialog, DialogContent } from "@/shared/ui/components/dialog";

type WantedItemDialogProps = Pick<ComponentProps<typeof Dialog>, "open" | "onOpenChange"> &
    Pick<ComponentProps<typeof DialogContent>, "initialFocus" | "className"> & { children: ReactNode };

export function WantedItemDialog({ open, onOpenChange, initialFocus, className, children }: WantedItemDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                initialFocus={initialFocus}
                className={cn(
                    "max-h-screen w-11/12 max-w-lg gap-0 overflow-y-auto rounded-xl border border-line-strong bg-surface p-0 shadow-modal max-xl:max-h-dialog sm:max-w-lg",
                    className,
                )}
            >
                {children}
            </DialogContent>
        </Dialog>
    );
}
