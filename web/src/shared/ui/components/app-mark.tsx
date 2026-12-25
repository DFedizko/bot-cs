import { Crosshair } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

const MARK_STROKE = 2.4;

export function AppMark({ className, ...props }: ComponentProps<"span">) {
    return (
        <span
            className={cn("grid shrink-0 place-items-center bg-primary text-primary-foreground", className)}
            {...props}
        >
            <Crosshair aria-hidden className="size-2/3" strokeWidth={MARK_STROKE} />
        </span>
    );
}
