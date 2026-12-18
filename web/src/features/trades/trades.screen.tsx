import type { SearchChangeOptions, TradesSearch } from "./model/trades-search";
import { TradesView } from "./view/trades.view";
import { useTradesViewModel } from "./view-model/useTradesViewModel";

type TradesScreenProps = {
    accountId: string;
    search: TradesSearch;
    onSearchChange: (search: TradesSearch, options?: SearchChangeOptions) => void;
};

export function TradesScreen(props: TradesScreenProps) {
    return <TradesView {...useTradesViewModel(props)} />;
}
