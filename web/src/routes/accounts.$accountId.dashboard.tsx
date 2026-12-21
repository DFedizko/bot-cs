import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import type { SearchSchemaInput } from "@tanstack/react-router";
import { DEFAULT_DASHBOARD_SEARCH, validateDashboardSearch } from "@/features/dashboard";
import type { RawDashboardSearch } from "@/features/dashboard";
import { DashboardPage } from "@/pages/dashboard.page";

export const Route = createFileRoute("/accounts/$accountId/dashboard")({
    validateSearch: (search: RawDashboardSearch & SearchSchemaInput) => validateDashboardSearch(search),
    search: {
        middlewares: [
            stripSearchParams(DEFAULT_DASHBOARD_SEARCH),
            ({ search, next }) => validateDashboardSearch(next(search)),
        ],
    },
    component: DashboardPage,
});
