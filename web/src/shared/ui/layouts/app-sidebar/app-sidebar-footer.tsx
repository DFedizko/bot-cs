import { Settings } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { SidebarFooter, SidebarMenu } from "@/shared/ui/components/sidebar";
import { AppSidebarItem } from "./app-sidebar-item";
import { NAV_ICON_STROKE } from "./nav-icon-stroke";

type AppSidebarFooterProps = ComponentProps<typeof SidebarFooter> & { signOut: ReactNode };

export function AppSidebarFooter({ signOut, className, children, ...props }: AppSidebarFooterProps) {
    return (
        <SidebarFooter className={cn("gap-3 p-0", className)} {...props}>
            <SidebarMenu aria-label="App" className="gap-px">
                <AppSidebarItem label="Settings">
                    <Settings aria-hidden strokeWidth={NAV_ICON_STROKE} />
                </AppSidebarItem>
                {signOut}
            </SidebarMenu>
            {children}
        </SidebarFooter>
    );
}
