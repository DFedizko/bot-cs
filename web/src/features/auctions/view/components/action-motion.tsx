import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import type { AuctionAction } from "../../model/auction-action";
import { ACTION_DRAWINGS } from "./action-drawings";

type ActionMotionProps = Omit<ComponentProps<"svg">, "children"> & { action: AuctionAction; still?: boolean };

const VIEW_BOX = "0 0 120 96";
const LINE_WIDTH = 2.5;

export function ActionMotion({ action, still = false, className, ...props }: ActionMotionProps) {
    const Drawing = ACTION_DRAWINGS[action];
    return (
        <svg
            aria-hidden
            data-motion={still ? "still" : "play"}
            viewBox={VIEW_BOX}
            strokeWidth={LINE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn("block h-auto w-full overflow-visible fill-none stroke-ink", className)}
            {...props}
        >
            <Drawing />
        </svg>
    );
}
