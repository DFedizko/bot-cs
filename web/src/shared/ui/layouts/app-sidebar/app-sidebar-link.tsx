import type { ReactElement, ReactNode } from "react";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/shared/ui/components/sidebar";
import { APP_SIDEBAR_NAV_BUTTON } from "./app-sidebar-nav-button";
import { AppSidebarLabel } from "./app-sidebar-label";

type AppSidebarLinkProps = {
    label: string;
    isActive?: boolean;
    render: ReactElement;
    mark?: ReactNode;
    children: ReactNode;
};

export function AppSidebarLink({ label, isActive = false, render, mark, children }: AppSidebarLinkProps) {
    const { setOpenMobile } = useSidebar();
    return (
        <SidebarMenuItem>
            <SidebarMenuButton
                render={render}
                isActive={isActive}
                tooltip={label}
                aria-label={label}
                onClick={() => setOpenMobile(false)}
                className={APP_SIDEBAR_NAV_BUTTON}
            >
                {children}
                <AppSidebarLabel>{label}</AppSidebarLabel>
            </SidebarMenuButton>
            {mark}
        </SidebarMenuItem>
    );
}
