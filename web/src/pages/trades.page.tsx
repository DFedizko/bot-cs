import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { CurrencyPickerScreen } from "@/features/currency";
import { TradesScreen } from "@/features/trades";
import type { SearchChangeOptions, TradesSearch } from "@/features/trades";
import { AppTopbar, AppTopbarTitle } from "@/shared/ui/layouts/app-topbar";

const TRADES_ROUTE = "/accounts/$accountId/trades";

export function TradesPage() {
    const { accountId } = useParams({ from: TRADES_ROUTE });
    const search = useSearch({ from: TRADES_ROUTE });
    const navigate = useNavigate({ from: TRADES_ROUTE });
    const changeSearch = (next: TradesSearch, options: SearchChangeOptions = {}) =>
        void navigate({ search: next, replace: options.replace });
    return (
        <>
            <AppTopbar>
                <AppTopbarTitle>Trades</AppTopbarTitle>
                <span className="flex-1" />
                <CurrencyPickerScreen />
            </AppTopbar>
            <TradesScreen accountId={accountId} search={search} onSearchChange={changeSearch} />
        </>
    );
}
