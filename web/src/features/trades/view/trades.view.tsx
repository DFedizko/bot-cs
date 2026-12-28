import { useIsMobile } from "@/shared/hooks/use-mobile";
import { Pager } from "@/shared/ui/components/pager";
import type { TradesViewModel } from "../view-model/useTradesViewModel";
import { TradesCards } from "./components/trades-cards";
import { TradesEmpty } from "./components/trades-empty";
import { TradesError } from "./components/trades-error";
import { TradesLoading } from "./components/trades-loading";
import { TradesNoMatch } from "./components/trades-no-match";
import { TradesTable } from "./components/trades-table";
import { TradesToolbar } from "./components/trades-toolbar";

function TradesContent(viewModel: TradesViewModel) {
    const { status, pagination } = viewModel;
    const isMobile = useIsMobile();
    if (status === "loading") return <TradesLoading count={pagination.pageSize} />;
    if (status === "no-match") return <TradesNoMatch />;
    if (isMobile) return <TradesCards {...viewModel} />;
    return <TradesTable {...viewModel} />;
}

export function TradesView(viewModel: TradesViewModel) {
    const { status, pagination, retry, selectPage, selectPageSize } = viewModel;
    if (status === "empty") return <TradesEmpty />;
    if (status === "error") return <TradesError onRetry={retry} />;
    return (
        <section aria-label="Trades" className="flex flex-1 flex-col gap-4 overflow-y-auto p-3 md:p-4 lg:p-6">
            <TradesToolbar {...viewModel} />
            <TradesContent {...viewModel} />
            {status === "ready" && (
                <Pager
                    pagination={pagination}
                    unit="trades"
                    onPageChange={selectPage}
                    onPageSizeChange={selectPageSize}
                />
            )}
        </section>
    );
}
