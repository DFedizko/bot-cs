import { Link, useMatchRoute } from "@tanstack/react-router";
import { ArrowLeftRight, ChartColumn, Gavel, LocateFixed, Wallet } from "lucide-react";
import { SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarMenu } from "@/shared/ui/components/sidebar";
import { AppSidebarItem } from "./app-sidebar-item";
import { AppSidebarLink } from "./app-sidebar-link";
import { NAV_ICON_STROKE } from "./nav-icon-stroke";

type AppSidebarNavigationProps = { accountId: string };

const DASHBOARD_ROUTE = "/accounts/$accountId/dashboard";
const WANTED_ITEMS_ROUTE = "/accounts/$accountId/wanted-items";
const TRADES_ROUTE = "/accounts/$accountId/trades";

export function AppSidebarNavigation({ accountId }: AppSidebarNavigationProps) {
    const matchRoute = useMatchRoute();
    const isCurrent = (to: typeof DASHBOARD_ROUTE | typeof WANTED_ITEMS_ROUTE | typeof TRADES_ROUTE) =>
        Boolean(matchRoute({ to }));
    return (
        <SidebarContent>
            <SidebarGroup className="p-0">
                <SidebarGroupLabel className="h-auto px-3 pb-3 text-label text-faint">Bot</SidebarGroupLabel>
                <SidebarMenu aria-label="Bot" className="gap-px">
                    <AppSidebarLink
                        label="Dashboard"
                        isActive={isCurrent(DASHBOARD_ROUTE)}
                        render={<Link to={DASHBOARD_ROUTE} params={{ accountId }} />}
                    >
                        <ChartColumn aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarLink>
                    <AppSidebarLink
                        label="Wanted items"
                        isActive={isCurrent(WANTED_ITEMS_ROUTE)}
                        render={<Link to={WANTED_ITEMS_ROUTE} params={{ accountId }} />}
                    >
                        <LocateFixed aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarLink>
                    <AppSidebarItem label="Auctions">
                        <Gavel aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarItem>
                    <AppSidebarLink
                        label="Trades"
                        isActive={isCurrent(TRADES_ROUTE)}
                        render={<Link to={TRADES_ROUTE} params={{ accountId }} />}
                    >
                        <ArrowLeftRight aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarLink>
                    <AppSidebarItem label="Balance">
                        <Wallet aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarItem>
                </SidebarMenu>
            </SidebarGroup>
        </SidebarContent>
    );
}
