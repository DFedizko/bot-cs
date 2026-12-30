import { Outlet, useParams } from "@tanstack/react-router";
import { AccountSwitcherScreen } from "@/features/accounts";
import { PausedMarkScreen } from "@/features/auctions";
import { SignOutScreen } from "@/features/auth";
import { AddWantedItemScreen, CatalogSearchScreen, EditWantedItemScreen } from "@/features/wanted-items";
import { AppContent } from "@/shared/ui/layouts/app-content";
import { AppShellLayout } from "@/shared/ui/layouts/app-shell.layout";
import { AppSidebar, AppSidebarFooter, AppSidebarHeader, AppSidebarNavigation } from "@/shared/ui/layouts/app-sidebar";
import { AppCommandPalette } from "@/shared/ui/layouts/app-topbar";

const ACCOUNT_ROUTE = "/accounts/$accountId";

export function AccountPage() {
    const { accountId } = useParams({ from: ACCOUNT_ROUTE });
    return (
        <AppShellLayout>
            <AppSidebar>
                <AppSidebarHeader />
                <AppSidebarNavigation accountId={accountId} auctionsMark={<PausedMarkScreen accountId={accountId} />} />
                <AppSidebarFooter signOut={<SignOutScreen />}>
                    <AccountSwitcherScreen accountId={accountId} />
                </AppSidebarFooter>
            </AppSidebar>
            <AppContent>
                <Outlet />
            </AppContent>
            <AppCommandPalette>
                <CatalogSearchScreen accountId={accountId} />
            </AppCommandPalette>
            <AddWantedItemScreen accountId={accountId} />
            <EditWantedItemScreen key={accountId} accountId={accountId} />
        </AppShellLayout>
    );
}
