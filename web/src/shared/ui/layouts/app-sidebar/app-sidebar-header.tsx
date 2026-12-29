import { AppLogo } from "@/shared/ui/components/app-logo";
import { SidebarHeader, useSidebar } from "@/shared/ui/components/sidebar";
import { AppSidebarClose } from "./app-sidebar-close";
import { AppSidebarToggle } from "./app-sidebar-toggle";

export function AppSidebarHeader() {
    const { state, isMobile } = useSidebar();
    return (
        <SidebarHeader className="flex-row items-center justify-between gap-2 px-1 pt-1 pb-6 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-3 group-data-[collapsible=icon]:px-0">
            <AppLogo isCompact={state === "collapsed" && !isMobile} />
            {isMobile ? <AppSidebarClose /> : <AppSidebarToggle />}
        </SidebarHeader>
    );
}
