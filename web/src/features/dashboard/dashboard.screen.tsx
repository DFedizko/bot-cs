import type { DashboardSearch, SearchChangeOptions } from "./model/dashboard-search";
import { DashboardView } from "./view/dashboard.view";
import { useDashboardViewModel } from "./view-model/useDashboardViewModel";

type DashboardScreenProps = {
    accountId: string;
    search: DashboardSearch;
    onSearchChange: (search: DashboardSearch, options?: SearchChangeOptions) => void;
};

export function DashboardScreen(props: DashboardScreenProps) {
    return <DashboardView {...useDashboardViewModel(props)} />;
}
