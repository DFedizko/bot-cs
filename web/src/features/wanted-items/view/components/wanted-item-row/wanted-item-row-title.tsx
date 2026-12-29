import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function WantedItemRowTitle({ className, ...props }: ComponentProps<"h3">) {
    return <h3 className={cn("text-base font-medium wrap-break-word text-ink @4xl:truncate", className)} {...props} />;
}
