import { Link, useMatchRoute } from "@tanstack/react-router";
import { ArrowLeftRight, ChartColumn, Gavel, LocateFixed } from "lucide-react";
import type { ReactNode } from "react";
import { SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarMenu } from "@/shared/ui/components/sidebar";
import { AppSidebarLink } from "./app-sidebar-link";
import { NAV_ICON_STROKE } from "./nav-icon-stroke";

type AppSidebarNavigationProps = { accountId: string; auctionsMark: ReactNode };

const DASHBOARD_ROUTE = "/accounts/$accountId/dashboard";
const WANTED_ITEMS_ROUTE = "/accounts/$accountId/wanted-items";
const AUCTIONS_ROUTE = "/accounts/$accountId/auctions";
const TRADES_ROUTE = "/accounts/$accountId/trades";

type PageRoute = typeof DASHBOARD_ROUTE | typeof WANTED_ITEMS_ROUTE | typeof AUCTIONS_ROUTE | typeof TRADES_ROUTE;

export function AppSidebarNavigation({ accountId, auctionsMark }: AppSidebarNavigationProps) {
    const matchRoute = useMatchRoute();
    const isCurrent = (to: PageRoute) => Boolean(matchRoute({ to }));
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
                    <AppSidebarLink
                        label="Auctions"
                        isActive={isCurrent(AUCTIONS_ROUTE)}
                        render={<Link to={AUCTIONS_ROUTE} params={{ accountId }} />}
                        mark={auctionsMark}
                    >
                        <Gavel aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarLink>
                    <AppSidebarLink
                        label="Trades"
                        isActive={isCurrent(TRADES_ROUTE)}
                        render={<Link to={TRADES_ROUTE} params={{ accountId }} />}
                    >
                        <ArrowLeftRight aria-hidden strokeWidth={NAV_ICON_STROKE} />
                    </AppSidebarLink>
                </SidebarMenu>
            </SidebarGroup>
        </SidebarContent>
    );
}
