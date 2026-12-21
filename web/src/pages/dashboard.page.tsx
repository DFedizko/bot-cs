import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { CurrencyPickerScreen } from "@/features/currency";
import { DashboardScreen } from "@/features/dashboard";
import type { DashboardSearch } from "@/features/dashboard";
import { AppTopbar, AppTopbarTitle } from "@/shared/ui/layouts/app-topbar";

const DASHBOARD_ROUTE = "/accounts/$accountId/dashboard";

export function DashboardPage() {
    const { accountId } = useParams({ from: DASHBOARD_ROUTE });
    const search = useSearch({ from: DASHBOARD_ROUTE });
    const navigate = useNavigate({ from: DASHBOARD_ROUTE });
    const changeSearch = (next: DashboardSearch) => void navigate({ search: next });
    return (
        <>
            <AppTopbar>
                <AppTopbarTitle>Dashboard</AppTopbarTitle>
                <span className="flex-1" />
                <CurrencyPickerScreen />
            </AppTopbar>
            <DashboardScreen accountId={accountId} search={search} onSearchChange={changeSearch} />
        </>
    );
}
