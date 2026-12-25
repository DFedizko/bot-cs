import type { ReactNode } from "react";
import { SidebarMenuButton, SidebarMenuItem } from "@/shared/ui/components/sidebar";
import { AppSidebarLabel } from "./app-sidebar-label";
import { APP_SIDEBAR_NAV_BUTTON } from "./app-sidebar-nav-button";

type AppSidebarActionProps = {
    label: string;
    alert?: string;
    disabled?: boolean;
    onClick: () => void;
    children: ReactNode;
};

export function AppSidebarAction({ label, alert, disabled, onClick, children }: AppSidebarActionProps) {
    return (
        <SidebarMenuItem>
            {alert && (
                <p role="alert" className="px-3 pb-1 text-helper text-danger group-data-[collapsible=icon]:sr-only">
                    {alert}
                </p>
            )}
            <SidebarMenuButton
                disabled={disabled}
                tooltip={label}
                aria-label={label}
                onClick={onClick}
                className={APP_SIDEBAR_NAV_BUTTON}
            >
                {children}
                <AppSidebarLabel>{label}</AppSidebarLabel>
            </SidebarMenuButton>
        </SidebarMenuItem>
    );
}
