import { APP_NAME } from "@/shared/lib/app-name";
import { AppMark } from "@/shared/ui/components/app-mark";
import { SidebarHeader } from "@/shared/ui/components/sidebar";
import { AppSidebarLabel } from "./app-sidebar-label";
import { AppSidebarToggle } from "./app-sidebar-toggle";

export function AppSidebarHeader() {
    return (
        <SidebarHeader className="flex-row items-center justify-between gap-2 px-1 pt-1 pb-6 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-3 group-data-[collapsible=icon]:px-0">
            <span className="flex min-w-0 items-center gap-2">
                <AppMark className="size-7 rounded-md" />
                <AppSidebarLabel className="font-mono text-lg font-semibold group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:absolute">
                    {APP_NAME}
                </AppSidebarLabel>
            </span>
            <AppSidebarToggle />
        </SidebarHeader>
    );
}
