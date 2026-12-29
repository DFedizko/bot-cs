import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

type WantedItemRowProps = ComponentProps<"article"> & { name: string; enabled: boolean };

export function WantedItemRow({ name, enabled, className, ...props }: WantedItemRowProps) {
    return (
        <article
            aria-label={name}
            data-enabled={enabled}
            className={cn(
                "group/item flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-3 py-2 hover:bg-surface-2 @4xl:h-16 @4xl:flex-nowrap @4xl:px-4 @4xl:py-0",
                className,
            )}
            {...props}
        />
    );
}
