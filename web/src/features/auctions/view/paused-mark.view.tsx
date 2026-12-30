import { Pause } from "lucide-react";
import { SidebarMenuBadge } from "@/shared/ui/components/sidebar";
import type { PausedMarkViewModel } from "../view-model/usePausedMarkViewModel";

export function PausedMarkView({ isPaused }: PausedMarkViewModel) {
    if (!isPaused) return null;
    return (
        <SidebarMenuBadge className="right-2 gap-1 text-warning group-data-[collapsible=icon]:top-0! group-data-[collapsible=icon]:right-0 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:min-w-4 group-data-[collapsible=icon]:px-0 peer-hover/menu-button:text-warning peer-data-active/menu-button:text-warning max-md:peer-data-[size=default]/menu-button:top-3">
            <Pause aria-hidden className="size-3" />
            <span className="group-data-[collapsible=icon]:sr-only">Paused</span>
        </SidebarMenuBadge>
    );
}
