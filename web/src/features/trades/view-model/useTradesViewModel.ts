import { useLastPageRedirect } from "@/shared/hooks/useLastPageRedirect";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { toPaginationState } from "@/shared/lib/pagination/to-pagination-state";
import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import { toSortDirection } from "../model/to-sort-direction";
import { toTradeRow } from "../model/to-trade-row";
import { toTradesQuery } from "../model/to-trades-query";
import { toTradesStatus } from "../model/to-trades-status";
import type { TradeRecord } from "../model/trade-record";
import { TRADES_PAGE_SIZES } from "../model/trades-page-sizes";
import type { SearchChangeOptions, TradesSearch } from "../model/trades-search";
import type { TradesSortField } from "../model/trades-sort-field";
import { useTradeLockClock } from "./hooks/useTradeLockClock";
import { useTradesSearchActions } from "./hooks/useTradesSearchActions";
import { useTradesService } from "./ports/trades.service";
import { useTradesQuery } from "./queries/useTradesQuery";

type TradesViewModelProps = {
    accountId: string;
    search: TradesSearch;
    onSearchChange: (search: TradesSearch, options?: SearchChangeOptions) => void;
};

const NO_TRADES = 0;
const NO_RECORDS: ReadonlyArray<TradeRecord> = [];
const SEARCH_DELAY_MS = 300;

export function useTradesViewModel({ accountId, search, onSearchChange }: TradesViewModelProps) {
    const service = useTradesService();
    const currency = useCurrencyPreferenceStore((state) => state.currency);
    const q = useDebouncedValue(search.q, SEARCH_DELAY_MS);
    const query = toTradesQuery({ ...search, q });
    const { data, isPending, isError, isPlaceholderData, refetch } = useTradesQuery(
        service,
        accountId,
        query,
        currency,
    );
    const records = data?.items ?? NO_RECORDS;
    const now = useTradeLockClock(records, refetch);
    const pagination = toPaginationState(data?.total ?? NO_TRADES, search, TRADES_PAGE_SIZES);
    useLastPageRedirect(search, data ? pagination.pageCount : null, onSearchChange);
    return {
        status: toTradesStatus({ isPending, isError, isPlaceholderData, total: data?.total, query }),
        search,
        rows: records.map((record) => toTradeRow(record, now)),
        pagination,
        sortDirectionOf: (field: TradesSortField) => toSortDirection(search, field),
        ...useTradesSearchActions(search, onSearchChange),
        retry: () => void refetch(),
    };
}

export type TradesViewModel = ReturnType<typeof useTradesViewModel>;
